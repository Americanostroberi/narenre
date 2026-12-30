const immuneOptions = ["Sakit kepala", "Sakit perut", "Sakit kaki", "Pusing", "Migrain", "Demam", "Asam lambung", "Other"];
const feelingOptions = ["Stress", "Cemas", "Sedih", "Lelah", "Mudah marah", "Tidak termotivasi", "Kesepian", "Other"];

const careSuggestions = {
  "Sakit kepala": "Istirahat di ruangan tenang narendraa, minum air putih, hindari layar terlalu lamaaa.",
  "Sakit perut": "Makannya pelan-pelan, pilih makanan ringan jangan langsung berat, hindari makanan pedas atau berminyak yah!.",
  "Sakit kaki": "Istirahatkan kaki, hindari aktivitas berat, gunakan kompres sesuai kebutuhan.",
  "Pusing": "Duduk atau berbaring dengan perlahan narendra, hindari berpindah posisi mendadak oke, tetap terhidrasi minum air putih yang cukup.",
  "Migrain": "Istirahat di tempat redup dan tenang narendra, hindari suara atau cahaya menyilaukan seperti layar hp.",
  "Demam": "Istirahat degan benar narendra, minum banyak cairan, lalu ukur suhu kamu secara berkala.",
  "Asam lambung": "Makan sedikit tapi sering naren, hindari makanan pedas/asam, jangan langsung tidur setelah makan yah.",
  "Stress": "Ambil napas perlahan narendra, kurangi beban hari ini, lakukan aktivitas yang menenangkan okee.",
  "Cemas": "Atur napas perlahan narendra, batasi kafein kamu, bicarakan perasaan pada orang terpercaya seperti aku.",
  "Sedih": "Berikan waktu untuk merasakan apa yang kamu rasakan, hubungi orang terdekat salah satunya aku, lakukan aktivitas menenangkan seperti mrnulis.",
  "Lelah": "Istirahat tanpa rasa bersalah narendra, kurangi aktivitas beratmu itu, pastikan waktu tidur cukup.",
  "Mudah marah": "Hihi marah wajar kok tapi jangan kebablasan yah naren, bernapas perlahan okei, pindah ke suasana yang lebih tenang jika dirasa kamu masih marah.",
  "Tidak termotivasi": "Aku tahu kamu bisa naren!! ada aku yang terus menyemangati kamu, fokus pada satu hal yang paling mudah dulu yah! jangan sekaligus.",
  "Kesepian": "Hubungi aku yahh aku disini, atau tuliskan apa yang sedang kamu rasakan di kolom chat yang terhubung denganku."
};

const treatmentSuggestions = {
  "Sakit kepala": [{ name: "Paracetamol", note: "Ikuti dosis pada kemasan naren jangan lebih, makan sebelum minum obat ; jika gejala berulang atau berat, konsultasikan ke dokter." }],
  "Sakit perut": [{ name: "Air hangat", note: "Istirahatkan perut kamu dan hindari makanan berat dulu untuk sementara waktu yah!." }],
  "Sakit kaki": [{ name: "Kompres dingin", note: "Gunakan selama 15-20 menit jangan terlalu lama loh, dan istirahatkan kakinya." }],
  "Pusing": [{ name: "Air putih", note: "Minum cukup cairan narendra, duduk dengan perlahan, dan aku mohon hindari aktivitas mendadak." }],
  "Migrain": [{ name: "Paracetamol", note: "Hanya sesuai petunjuk kemasan, jangan kamu minum overdosis. Konsultasi dokter bila migrain berat atau sering terjadi, jangan di tahan." }],
  "Demam": [{ name: "Paracetamol", note: "Gunakan sesuai petunjuk kemasan dan harus makan dulu sebelum minum, jangan lebih dari 1 dosis dan ukur suhu berkala." }],
  "Asam lambung": [{ name: "Antasida", note: "Pilih sesuai petunjuk kemasan narendrajangan lebih dan hindari obat rutin tanpa konsultasi mengerti!." }],
  "Stress": [{ name: "Take a Break", note: "Berhenti sejenak, bernapas perlahan, dan kurangi beban hari ini." }],
  "Cemas": [{ name: "Calm Breathing", note: "Tarik napas 5 detik, tahan 2 detik, lalu buang napas 5 detik." }],
  "Sedih": [{ name: "Talk to Someone", note: "Hubungi orang terpercaya narendra, seperti aku dan ceritakan apa yang sedang kamu rasakan." }],
  "Lelah": [{ name: "Go to Dream", note: "Beristirahat dan tidur cukup menegerti?; kurangi aktivitas berat sementara waktu." }],
  "Mudah marah": [{ name: "Pause & Breathe", note: "Jeda sebelum bereaksi dan pindah ke suasana yang lebih tenang narendraa aku tau kamu bisa." }],
  "Tidak termotivasi": [{ name: "Small Step", note: "Mulai satu langkah kecil yang mudah diselesaikan dalam 10 menit okeee." }],
  "Kesepian": [{ name: "Stay Connected", note: "Hubungi aku, teman atau keluargamu, atau bergabung dalam aktivitas yang menurut kamu nyaman." }]
};

const reminderDate = document.querySelector("#reminderDate");
const immuneOptionsElement = document.querySelector("#immuneOptions");
const feelingOptionsElement = document.querySelector("#feelingOptions");
const detailSection = document.querySelector("#detailSection");
const selectedTitle = document.querySelector("#selectedTitle");
const customConditionWrap = document.querySelector("#customConditionWrap");
const customCondition = document.querySelector("#customCondition");
const careNotes = document.querySelector("#careNotes");
const medicineList = document.querySelector("#medicineList");
const savedReminders = document.querySelector("#savedReminders");

let selectedCategory = "";
let selectedCondition = "";
let reminders = JSON.parse(localStorage.getItem("princeNarenReminders") || "[]");

function localDateTimeValue(date = new Date()) {
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 16);
}

reminderDate.value = localDateTimeValue();
document.querySelector("#todayBadge").textContent =
  new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long" }).format(new Date());

function renderOptions(container, options, category) {
  container.innerHTML = options.map((option) => `
    <button class="option-button" type="button" data-category="${category}" data-condition="${option}">
      ${option}
    </button>
  `).join("");
}

renderOptions(immuneOptionsElement, immuneOptions, "Immune System");
renderOptions(feelingOptionsElement, feelingOptions, "Feeling");

document.querySelectorAll(".category-toggle").forEach((button) => {
  button.addEventListener("click", () => {
    const options = button.dataset.category === "immune" ? immuneOptionsElement : feelingOptionsElement;
    const willOpen = !options.classList.contains("open");
    document.querySelectorAll(".category-options").forEach((element) => element.classList.remove("open"));
    document.querySelectorAll(".category-toggle").forEach((element) => element.setAttribute("aria-expanded", "false"));
    if (willOpen) {
      options.classList.add("open");
      button.setAttribute("aria-expanded", "true");
    }
  });
});

document.querySelectorAll(".option-button").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".option-button").forEach((element) => element.classList.remove("selected"));
    button.classList.add("selected");
    selectedCategory = button.dataset.category;
    selectedCondition = button.dataset.condition;
    selectedTitle.textContent = `${selectedCategory} — ${selectedCondition}`;
    customConditionWrap.hidden = selectedCondition !== "Other";
    careNotes.value = careSuggestions[selectedCondition] || "";
    renderTreatmentSuggestions(selectedCondition);
    detailSection.hidden = false;
    detailSection.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
});

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function renderTreatmentSuggestions(condition) {
  medicineList.innerHTML = "";
  const suggestions = treatmentSuggestions[condition] || [{
    name: "Konsultasi penanganan",
    note: "Tuliskan kondisi khusus dan tindakan yang disarankan oleh tenaga kesehatan."
  }];

  suggestions.forEach((suggestion) => {
    addMedicineRow(suggestion.name, suggestion.note);
  });
}

function addMedicineRow(name = "", note = "") {
  const row = document.createElement("div");
  row.className = "medicine-row";
  row.innerHTML = `
    <div class="treatment-suggestion">
      <strong>${escapeHtml(name)}</strong>
      <small>${escapeHtml(note)}</small>
    </div>
    <label class="time-label">
      <span>Waktu</span>
      <input type="time" class="medicine-time" />
    </label>
  `;
  medicineList.appendChild(row);
}

document.querySelector("#clearSelection").addEventListener("click", () => {
  selectedCategory = "";
  selectedCondition = "";
  detailSection.hidden = true;
  document.querySelectorAll(".option-button").forEach((element) => element.classList.remove("selected"));
});

document.querySelector("#saveReminder").addEventListener("click", () => {
  if (!selectedCondition) {
    alert("Pilih satu kondisi terlebih dahulu.");
    return;
  }
  if (!reminderDate.value) {
    alert("Masukkan tanggal dan waktu reminder.");
    return;
  }

  const conditionName = selectedCondition === "Other"
    ? customCondition.value.trim() || "Kondisi lainnya"
    : selectedCondition;

  const medicines = [...document.querySelectorAll(".medicine-row")].map((row) => ({
    name: row.querySelector(".treatment-suggestion strong").textContent.trim(),
    note: row.querySelector(".treatment-suggestion small").textContent.trim(),
    time: row.querySelector(".medicine-time").value
  })).filter((medicine) => medicine.name || medicine.time);

  reminders.push({
    id: crypto.randomUUID(),
    dateTime: reminderDate.value,
    category: selectedCategory,
    condition: conditionName,
    care: careNotes.value.trim(),
    medicines
  });

  localStorage.setItem("princeNarenReminders", JSON.stringify(reminders));
  renderSavedReminders();
  scheduleBrowserCheck();
  alert("Reminder berhasil disimpan.");
});

function formatDateTime(value) {
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "full", timeStyle: "short" }).format(new Date(value));
}

function renderSavedReminders() {
  if (!reminders.length) {
    savedReminders.innerHTML = `<div class="empty-state">Belum ada reminder tersimpan.</div>`;
    return;
  }

  savedReminders.innerHTML = [...reminders]
    .sort((a, b) => new Date(a.dateTime) - new Date(b.dateTime))
    .map((reminder) => `
      <article class="saved-item">
        <div>
          <h3>${escapeHtml(reminder.category)} — ${escapeHtml(reminder.condition)}</h3>
          <p>${escapeHtml(formatDateTime(reminder.dateTime))}</p>
          ${reminder.care ? `<p>${escapeHtml(reminder.care)}</p>` : ""}
          ${reminder.medicines.length ? `<p>Saran: ${reminder.medicines.map((medicine) =>
            `${escapeHtml(medicine.name || "Penanganan")}${medicine.time ? ` pukul ${escapeHtml(medicine.time)}` : ""}${medicine.note ? ` — ${escapeHtml(medicine.note)}` : ""}`
          ).join("<br>")}</p>` : ""}
        </div>
        <button class="delete-reminder" type="button" data-id="${reminder.id}" aria-label="Hapus reminder">Hapus</button>
      </article>
    `).join("");

  document.querySelectorAll(".delete-reminder").forEach((button) => {
    button.addEventListener("click", () => {
      reminders = reminders.filter((reminder) => reminder.id !== button.dataset.id);
      localStorage.setItem("princeNarenReminders", JSON.stringify(reminders));
      renderSavedReminders();
    });
  });
}

document.querySelector("#enableNotifications").addEventListener("click", async () => {
  if (!("Notification" in window)) {
    alert("Browser ini tidak mendukung notifikasi.");
    return;
  }
  const permission = await Notification.requestPermission();
  if (permission === "granted") {
    scheduleBrowserCheck();
    alert("Notifikasi browser telah diaktifkan.");
  }
});

let notificationInterval;
function scheduleBrowserCheck() {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  clearInterval(notificationInterval);
  notificationInterval = setInterval(() => {
    const now = Date.now();
    reminders.forEach((reminder) => {
      const due = new Date(reminder.dateTime).getTime();
      if (due <= now && due > now - 60_000) {
        new Notification(`Reminder Prince Naren: ${reminder.condition}`, {
          body: reminder.care || "Saatnya melihat pengingat Narennnn."
        });
      }
    });
  }, 30_000);
}

renderSavedReminders();
