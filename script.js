// >>> TROQUE pelo número que vai receber as denúncias
// (código do país + DDD + número, só dígitos. Ex.: 5593999999999)
const WHATSAPP = "5597991674508";

/* ---------- Mapa ---------- */
const centro = [-1.7656, -55.8661]; // Oriximiná
const mapa = L.map("mapa").setView(centro, 9);

L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: "© OpenStreetMap"
}).addTo(mapa);

let marcador = null; // pino do local da denúncia
let ponto = null;    // coordenadas escolhidas
const rotulo = document.getElementById("coordenadas");

function marcar(lat, lng) {
  ponto = { lat, lng };
  if (marcador) marcador.setLatLng([lat, lng]);
  else marcador = L.marker([lat, lng]).addTo(mapa);
  rotulo.textContent = "Local marcado: " + lat.toFixed(5) + ", " + lng.toFixed(5);
}

// Marcar clicando no mapa
mapa.on("click", e => marcar(e.latlng.lat, e.latlng.lng));

/* ---------- Localização em tempo real ---------- */
let acompanhando = null; // id do watchPosition
let bolinha = null;      // marcador da posição ao vivo
let precisao = null;     // círculo de precisão
const botaoGps = document.getElementById("usarLocalizacao");

botaoGps.addEventListener("click", () => {
  // Segundo clique: para de acompanhar
  if (acompanhando !== null) {
    navigator.geolocation.clearWatch(acompanhando);
    acompanhando = null;
    botaoGps.textContent = "Usar minha localização";
    rotulo.textContent = "Acompanhamento parado.";
    return;
  }

  if (!navigator.geolocation) {
    rotulo.textContent = "Seu navegador não permite localização. Marque no mapa.";
    return;
  }

  rotulo.textContent = "Buscando sua localização...";
  botaoGps.textContent = "Parar de acompanhar";
  let primeira = true;

  acompanhando = navigator.geolocation.watchPosition(
    pos => {
      const { latitude, longitude, accuracy } = pos.coords;

      if (!bolinha) {
        bolinha = L.circleMarker([latitude, longitude], {
          radius: 8, color: "#fff", weight: 2, fillColor: "#1f6f78", fillOpacity: 1
        }).addTo(mapa);
        precisao = L.circle([latitude, longitude], {
          radius: accuracy, color: "#1f6f78", weight: 1, fillOpacity: 0.12
        }).addTo(mapa);
      } else {
        bolinha.setLatLng([latitude, longitude]);
        precisao.setLatLng([latitude, longitude]).setRadius(accuracy);
      }

      if (primeira) { mapa.setView([latitude, longitude], 16); primeira = false; }
      else { mapa.panTo([latitude, longitude]); }

      // O ponto da denúncia acompanha a posição atual
      marcar(latitude, longitude);
      rotulo.textContent = "Ao vivo: " + latitude.toFixed(5) + ", " + longitude.toFixed(5) +
                           " (precisão de ~" + Math.round(accuracy) + " m)";
    },
    () => {
      rotulo.textContent = "Não foi possível obter a localização. Verifique a permissão do navegador.";
      botaoGps.textContent = "Usar minha localização";
      acompanhando = null;
    },
    { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 }
  );
});

/* ---------- Envio da denúncia ---------- */
const form = document.getElementById("formDenuncia");
const erro = document.getElementById("erro");

form.addEventListener("submit", e => {
  e.preventDefault();
  erro.textContent = "";

  const dados = Object.fromEntries(new FormData(form));
  const faltando = [];
  if (!dados.tipo) faltando.push("o tipo de problema");
  if (!dados.local.trim()) faltando.push("o local ou ponto de referência");
  if (!dados.descricao.trim()) faltando.push("a descrição");
  if (faltando.length) {
    erro.textContent = "Preencha " + faltando.join(", ") + ".";
    return;
  }

  const linhas = [
    "*Denúncia ambiental – Oriximiná Verde*",
    "Tipo: " + dados.tipo,
    "Local: " + dados.local.trim()
  ];
  if (ponto) linhas.push("Mapa: https://www.google.com/maps?q=" + ponto.lat.toFixed(6) + "," + ponto.lng.toFixed(6));
  if (dados.data) linhas.push("Data: " + dados.data.split("-").reverse().join("/"));
  linhas.push("Descrição: " + dados.descricao.trim());
  linhas.push("Denunciante: " + (dados.nome.trim() || "anônimo") + (dados.contato.trim() ? " – " + dados.contato.trim() : ""));

  const url = "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(linhas.join("\n"));
  document.getElementById("linkZap").href = url;
  document.getElementById("confirmacao").classList.add("visivel");
  window.open(url, "_blank", "noopener");
});
