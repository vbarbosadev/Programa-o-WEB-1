const fs = require("fs");
const { Readable } = require("stream");
const { google } = require("googleapis");
const pool = require("./db");
const config = require("./config");

function loadGoogleWebCredentials() {
  if (!fs.existsSync(config.google.credentialsPath)) {
    throw new Error("Arquivo de credenciais do Google nao encontrado.");
  }

  const credentials = JSON.parse(fs.readFileSync(config.google.credentialsPath, "utf8"));
  if (!credentials.web) {
    throw new Error("Credenciais OAuth do Google precisam ser do tipo web.");
  }

  return credentials.web;
}

function createOAuthClient() {
  const credentials = loadGoogleWebCredentials();
  const redirectUri = credentials.redirect_uris?.[0];

  if (!redirectUri) {
    throw new Error("Credenciais do Google sem redirect_uri.");
  }

  return new google.auth.OAuth2(
    credentials.client_id,
    credentials.client_secret,
    redirectUri
  );
}

function getAuthUrl(state) {
  return createOAuthClient().generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: config.google.scopes,
    state
  });
}

async function saveConnection(userId, tokens) {
  const current = await getConnection(userId);
  const accessToken = tokens.access_token || current?.access_token || null;
  const refreshToken = tokens.refresh_token || current?.refresh_token || null;
  const tokenExpiry = tokens.expiry_date ? new Date(tokens.expiry_date) : null;

  if (!accessToken) {
    throw new Error("Google nao retornou access_token.");
  }

  await pool.query(
    `INSERT INTO user_google_connections
       (user_id, access_token, refresh_token, token_expiry, scope, updated_at)
     VALUES ($1, $2, $3, $4, $5, NOW())
     ON CONFLICT (user_id)
     DO UPDATE SET
       access_token = EXCLUDED.access_token,
       refresh_token = COALESCE(EXCLUDED.refresh_token, user_google_connections.refresh_token),
       token_expiry = EXCLUDED.token_expiry,
       scope = EXCLUDED.scope,
       updated_at = NOW()`,
    [
      userId,
      accessToken,
      refreshToken,
      tokenExpiry,
      tokens.scope || current?.scope || config.google.scopes.join(" ")
    ]
  );
}

async function getConnection(userId) {
  const result = await pool.query(
    `SELECT access_token, refresh_token, token_expiry, scope
     FROM user_google_connections
     WHERE user_id = $1`,
    [userId]
  );

  return result.rows[0] || null;
}

async function deleteConnection(userId) {
  await pool.query("DELETE FROM user_google_connections WHERE user_id = $1", [userId]);
}

async function getAuthorizedDrive(userId) {
  const connection = await getConnection(userId);

  if (!connection) {
    return null;
  }

  const auth = createOAuthClient();
  auth.setCredentials({
    access_token: connection.access_token,
    refresh_token: connection.refresh_token,
    expiry_date: connection.token_expiry ? new Date(connection.token_expiry).getTime() : null
  });

  auth.on("tokens", (tokens) => {
    saveConnection(userId, tokens).catch((error) => {
      console.error("Falha ao atualizar tokens do Google:", error);
    });
  });

  return google.drive({ version: "v3", auth });
}

async function exchangeCodeForTokens(code) {
  const auth = createOAuthClient();
  const { tokens } = await auth.getToken(code);
  return tokens;
}

async function listFiles(userId, query = "") {
  const drive = await getAuthorizedDrive(userId);

  if (!drive) {
    return null;
  }

  const filters = ["trashed = false"];
  const trimmedQuery = query.trim();

  if (trimmedQuery) {
    filters.push(`name contains '${trimmedQuery.replace(/'/g, "\\'")}'`);
  }

  const response = await drive.files.list({
    pageSize: 20,
    q: filters.join(" and "),
    orderBy: "modifiedTime desc",
    fields: "files(id,name,mimeType,webViewLink,iconLink,modifiedTime)"
  });

  return response.data.files || [];
}

async function getFile(userId, fileId) {
  const drive = await getAuthorizedDrive(userId);

  if (!drive) {
    return null;
  }

  const response = await drive.files.get({
    fileId,
    fields: "id,name,mimeType,webViewLink"
  });

  return response.data;
}

function escapeDriveQueryValue(value) {
  return String(value).replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

async function findOrCreateSubjectFolder(userId, subjectName) {
  const drive = await getAuthorizedDrive(userId);

  if (!drive) {
    return null;
  }

  const folderName = `SH - ${subjectName}`;
  const escapedFolderName = escapeDriveQueryValue(folderName);
  const response = await drive.files.list({
    pageSize: 1,
    q: [
      "mimeType = 'application/vnd.google-apps.folder'",
      "trashed = false",
      `name = '${escapedFolderName}'`
    ].join(" and "),
    fields: "files(id,name,webViewLink)"
  });

  if (response.data.files?.length) {
    return response.data.files[0];
  }

  const created = await drive.files.create({
    requestBody: {
      name: folderName,
      mimeType: "application/vnd.google-apps.folder"
    },
    fields: "id,name,webViewLink"
  });

  return created.data;
}

async function uploadBufferToSubjectFolder(userId, subjectName, file) {
  const drive = await getAuthorizedDrive(userId);

  if (!drive) {
    return null;
  }

  const folder = await findOrCreateSubjectFolder(userId, subjectName);
  const uploaded = await drive.files.create({
    requestBody: {
      name: file.originalname,
      parents: [folder.id]
    },
    media: {
      mimeType: file.mimetype || "application/octet-stream",
      body: Readable.from(file.buffer)
    },
    fields: "id,name,mimeType,webViewLink"
  });

  return {
    folder,
    file: uploaded.data
  };
}

async function uploadTextToSubjectFolder(userId, subjectName, filename, content) {
  const drive = await getAuthorizedDrive(userId);

  if (!drive) {
    return null;
  }

  const folder = await findOrCreateSubjectFolder(userId, subjectName);
  const uploaded = await drive.files.create({
    requestBody: {
      name: filename,
      parents: [folder.id]
    },
    media: {
      mimeType: "text/markdown",
      body: Readable.from(Buffer.from(content, "utf8"))
    },
    fields: "id,name,mimeType,webViewLink"
  });

  return {
    folder,
    file: uploaded.data
  };
}

module.exports = {
  deleteConnection,
  exchangeCodeForTokens,
  findOrCreateSubjectFolder,
  getAuthUrl,
  getConnection,
  getFile,
  listFiles,
  saveConnection,
  uploadBufferToSubjectFolder,
  uploadTextToSubjectFolder
};
