module.exports = [
  {
    name: "Ana Costa",
    email: "ana@studyhub.dev",
    passwordHash: "$2a$10$tO.M375g36c28xxHPX8Ine3a8yX8Cttk50JirKaxTn4FWHE8iHM4a",
    subjects: [
      {
        name: "Calculo I",
        materials: [
          {
            title: "Limites - aula 03",
            type: "video",
            content: "https://youtube.com/watch?v=studyhub-limites",
            isCompleted: false
          },
          {
            title: "Lista de exercicios de derivadas",
            type: "pdf",
            content: "https://drive.google.com/calculo-derivadas.pdf",
            isCompleted: true
          }
        ]
      },
      {
        name: "Programacao Web",
        materials: [
          {
            title: "Guia de HTML semantico",
            type: "link",
            content: "https://developer.mozilla.org/pt-BR/docs/Web/HTML",
            isCompleted: false
          },
          {
            title: "Anotacoes sobre formularios",
            type: "note",
            content: "Revisar validacao, labels, acessibilidade e feedback visual.",
            isCompleted: false
          }
        ]
      }
    ]
  },
  {
    name: "Bruno Lima",
    email: "bruno@studyhub.dev",
    passwordHash: "$2a$10$KOvkbgPzUqN.reubgtGgMuqNRfMvlBSZMpGzAGOU7tqIzmdB2h.JK",
    subjects: [
      {
        name: "Banco de Dados",
        materials: [
          {
            title: "Modelo relacional resumido",
            type: "pdf",
            content: "https://example.com/modelo-relacional.pdf",
            isCompleted: true
          },
          {
            title: "Video de normalizacao",
            type: "video",
            content: "https://youtube.com/watch?v=studyhub-normalizacao",
            isCompleted: false
          }
        ]
      },
      {
        name: "Engenharia de Software",
        materials: [
          {
            title: "Mapa mental de requisitos",
            type: "note",
            content: "Separar funcionais, nao funcionais e criterios de aceitacao.",
            isCompleted: false
          }
        ]
      }
    ]
  },
  {
    name: "Clara Souza",
    email: "clara@studyhub.dev",
    passwordHash: "$2a$10$LyxGkYOhpt/8mS4ivmEzSOWWwj8TaKvEplwy68Fexm/Xdezy/yio2",
    subjects: [
      {
        name: "Redes de Computadores",
        materials: [
          {
            title: "Resumo da camada de transporte",
            type: "note",
            content: "TCP confiavel, UDP leve, portas e multiplexacao.",
            isCompleted: true
          },
          {
            title: "Slides sobre roteamento",
            type: "pdf",
            content: "https://example.com/roteamento-slides.pdf",
            isCompleted: false
          }
        ]
      },
      {
        name: "Ingles Tecnico",
        materials: [
          {
            title: "Glossario de termos de TI",
            type: "link",
            content: "https://example.com/glossario-ti",
            isCompleted: false
          }
        ]
      }
    ]
  }
];
