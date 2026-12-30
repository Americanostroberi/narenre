const config = window.SUPABASE_CONFIG;
const chatStatus = document.querySelector("#chatStatus");
const notesStatus = document.querySelector("#notesStatus");
const loginForm = document.querySelector("#chatLoginForm");
const chatRoom = document.querySelector("#chatRoom");
const chatMessages = document.querySelector("#chatMessages");
const chatMessageForm = document.querySelector("#chatMessageForm");
const chatMessageInput = document.querySelector("#chatMessage");
const chatUser = document.querySelector("#chatUser");
const noteInput = document.querySelector("#quarterlyNote");
const noteMeta = document.querySelector("#notesMeta");
const saveNoteButton = document.querySelector("#saveQuarterlyNote");

function setStatuses(message) {
  chatStatus.textContent = message;
  notesStatus.textContent = message;
}

if (!config?.url || !config?.anonKey ||
    config.url.includes("YOUR_PROJECT_ID") ||
    config.anonKey.includes("YOUR_SUPABASE")) {
  setStatuses("Supabase belum dikonfigurasi");
} else {
  startSupabaseRoom().catch((error) => {
    setStatuses(`Gagal memulai room: ${error.message}`);
  });
}

async function startSupabaseRoom() {
  const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2");
  const supabase = createClient(config.url, config.anonKey);
  let currentUser = null;
  let currentRole = null;
  let messagesChannel = null;
  const displayNames = {
    editor: "princess rerehh",
    member: "prince naren"
  };
  let noteUpdatedAt = null;

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submit = loginForm.querySelector('button[type="submit"]');
    submit.disabled = true;
    chatStatus.textContent = "Sedang masuk...";

    const { data, error } = await supabase.auth.signInWithPassword({
      email: document.querySelector("#chatEmail").value.trim(),
      password: document.querySelector("#chatPassword").value
    });

    submit.disabled = false;
    if (error) {
      chatStatus.textContent = `Tidak bisa masuk: ${error.message}`;
      return;
    }

    await showSignedInState(data.user);
  });

  document.querySelector("#chatLogout").addEventListener("click", async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      chatStatus.textContent = `Gagal keluar: ${error.message}`;
      return;
    }
    resetSignedOutState();
  });

  chatMessageForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!currentUser) return;

    const body = chatMessageInput.value.trim();
    if (!body) return;

    const sendButton = chatMessageForm.querySelector('button[type="submit"]');
    sendButton.disabled = true;
    const { error } = await supabase.from("chat_messages").insert({
      sender_email: currentUser.email.toLowerCase(),
      body
    });
    sendButton.disabled = false;

    if (error) {
      chatStatus.textContent = `Pesan tidak terkirim: ${error.message}`;
      return;
    }
    chatMessageInput.value = "";
    await loadMessages();
  });

  saveNoteButton.addEventListener("click", async () => {
    if (currentRole !== "editor") return;
    saveNoteButton.disabled = true;
    const { data, error } = await supabase.rpc("save_quarterly_note", {
      note_text: noteInput.value
    });
    if (error) {
      notesStatus.textContent = `Catatan belum tersimpan: ${error.message}`;
      saveNoteButton.disabled = false;
      return;
    }

    const saved = Array.isArray(data) ? data[0] : data;
    renderNote(saved);
  });

  async function showSignedInState(user) {
    const { data: membership, error } = await supabase
      .from("room_members")
      .select("role")
      .limit(1)
      .maybeSingle();

    if (error || !membership) {
      await supabase.auth.signOut();
      resetSignedOutState();
      chatStatus.textContent = error
        ? `Tidak bisa memeriksa akses: ${error.message}`
        : "Email login belum terdaftar di daftar anggota room.";
      return;
    }

    currentUser = user;
    currentRole = membership.role;
    loginForm.hidden = true;
    chatRoom.hidden = false;
    chatUser.textContent = `Masuk sebagai ${displayNames[currentRole]}`;
    await Promise.all([loadMessages(), loadNote()]);
    subscribeToMessages();
  }

  function resetSignedOutState() {
    currentUser = null;
    currentRole = null;
    loginForm.hidden = false;
    chatRoom.hidden = true;
    chatMessages.replaceChildren();
    noteInput.value = "";
    noteInput.disabled = true;
    saveNoteButton.disabled = true;
    noteMeta.textContent = "Catatan dapat diperbarui setiap 3 bulan.";
    if (messagesChannel) {
      supabase.removeChannel(messagesChannel);
      messagesChannel = null;
    }
    setStatuses("Silakan masuk");
  }

  async function loadMessages() {
    const { data, error } = await supabase
      .from("chat_messages")
      .select("id, sender_email, body, created_at")
      .order("created_at", { ascending: true })
      .limit(300);

    if (error) {
      chatStatus.textContent = `Gagal memuat pesan: ${error.message}`;
      return;
    }

    chatMessages.replaceChildren();
    data.forEach((message) => {
      const item = document.createElement("article");
      item.className = `chat-message${message.sender_email.toLowerCase() === currentUser.email.toLowerCase() ? " mine" : ""}`;
      const sender = document.createElement("strong");
      const isOwnMessage = message.sender_email.toLowerCase() === currentUser.email.toLowerCase();
      const senderRole = isOwnMessage ? currentRole : currentRole === "editor" ? "member" : "editor";
      sender.textContent = displayNames[senderRole];
      const text = document.createElement("p");
      text.textContent = message.body;
      const time = document.createElement("time");
      time.dateTime = message.created_at;
      time.textContent = new Intl.DateTimeFormat("id-ID", {
        dateStyle: "short",
        timeStyle: "short"
      }).format(new Date(message.created_at));
      item.append(sender, text, time);
      chatMessages.append(item);
    });
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function subscribeToMessages() {
    if (messagesChannel) supabase.removeChannel(messagesChannel);
    messagesChannel = supabase
      .channel("private-reminder-room")
      .on("postgres_changes", {
        event: "INSERT",
        schema: "public",
        table: "chat_messages"
      }, () => loadMessages())
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR") chatStatus.textContent = "Koneksi chat realtime gagal.";
      });
  }

  async function loadNote() {
    const { data, error } = await supabase
      .from("quarterly_note")
      .select("body, updated_at, updated_by")
      .eq("id", 1)
      .single();

    if (error) {
      notesStatus.textContent = `Gagal memuat catatan: ${error.message}`;
      return;
    }
    renderNote(data);
  }

  function renderNote(note) {
    noteInput.value = note.body;
    const nextEdit = addMonths(new Date(note.updated_at), 3);
    const canEdit = currentRole === "editor" && Date.now() >= nextEdit.getTime();
    noteInput.disabled = currentRole !== "editor" || !canEdit;
    saveNoteButton.disabled = currentRole !== "editor" || !canEdit;
    noteMeta.textContent = currentRole === "editor"
      ? canEdit
        ? "Kamu sebagai editor bisa memperbarui catatan sekarang."
        : `Bisa diedit lagi ${formatDateTime(nextEdit.toISOString())}.`
      : `Terakhir diperbarui ${formatDateTime(note.updated_at)}. Hanya editor yang dapat mengubah catatan.`;
    notesStatus.textContent = currentRole === "editor" ? "Editor" : "Hanya baca";
  }

  function addMonths(date, months) {
    const day = date.getDate();
    date.setDate(1);
    date.setMonth(date.getMonth() + months);
    const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    date.setDate(Math.min(day, lastDay));
    return date;
  }

  function formatDateTime(value) {
    return new Intl.DateTimeFormat("id-ID", {
      dateStyle: "medium",
      timeStyle: "short"
    }).format(new Date(value));
  }

  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) {
    setStatuses(`Gagal memeriksa sesi: ${sessionError.message}`);
  } else if (sessionData.session) {
    await showSignedInState(sessionData.session.user);
  } else {
    setStatuses("Silakan masuk");
  }

  supabase.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_OUT" && !session) resetSignedOutState();
  });
}
