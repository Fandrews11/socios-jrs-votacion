// Configuración de la votación Socios Jrs
// Si SUPABASE_URL queda vacío, todo corre en "modo demo" (solo en esta compu, para probar).
window.SJRS = {
  SUPABASE_URL: "https://xdegruawquzyhfykwcmu.supabase.co",
  SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhkZWdydWF3cXV6eWhmeWt3Y211Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY4NTY2OTIsImV4cCI6MjExMjQzMjY5Mn0.tThm2aQUU2Q3BLK1tQOuZD-QHIjT2_0onVYU90Gd8PY",
  // Dirección pública de la página de votación (la que abre el QR)
  VOTE_URL: "https://fandrews11.github.io/socios-jrs-votacion/",

  NOMBRES: [
    "Brian Pereira",
    "José Carlos Carrillo",
    "Sebastián Núñez",
    "Cristian L. Pacheco",
    "Borys Chavarría",
    "José Carlos Herrera",
    "Cristian Peña",
    "Nicolás Limpias",
    "Nicolás Rivero",
    "Diego Centellas",
    "Andro Simunovic",
    "Francisco Andrews",
    "José Marco de las Muñecas",
    "José Carlo de las Muñecas",
    "Fabio Antelo",
    "Rodolfo Brunner",
    "Mariano Bellido",
    "Gustavo Melgar",
    "Gustavo Camacho",
    "Francisco Souza",
    "Nicolás Vaca Pinto",
    "Carlos Vincenti",
    "Julio Villagómez",
    "Christian L. López",
    "Enrique Diez",
    "Fabián Aguilera",
    "Luciano Jiménez"
  ],

  OPCIONES: [
    { id: "A", nombre: "Opción A", img: "img/opcion-a.jpg", color: "#FF6B00" },
    { id: "B", nombre: "Opción B", img: "img/opcion-b.jpg", color: "#0A9BFF" },
    { id: "C", nombre: "Opción C", img: "img/opcion-c.jpg", color: "#FFB020" }
  ]
};
