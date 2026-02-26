// =========================
// GLOBAL VARIABLES
// =========================

let supabaseClient = null;
let currentUser = null;
let selectedUser = null;
let adminPassword = "1234qwER.,";

// HTML Elements
let loginEmail,
  loginPhone,
  name,
  email,
  phone,
  gender,
  country,
  university,
  career,
  bio,
  profilePic,
  usersList,
  messages,
  messageInput,
  fileInput,
  chatHeader,
  userStatus,
  profileList,
  proofFile,
  subscriptionStatus,
  adminUsers;

// =========================
// WAIT FOR PAGE LOAD
// =========================

document.addEventListener("DOMContentLoaded", function () {
  console.log("System ready");

  // GET ELEMENTS
  loginEmail = document.getElementById("loginEmail");
  loginPhone = document.getElementById("loginPhone");

  name = document.getElementById("name");
  email = document.getElementById("email");
  phone = document.getElementById("phone");
  gender = document.getElementById("gender");
  country = document.getElementById("country");
  university = document.getElementById("university");
  career = document.getElementById("career");
  bio = document.getElementById("bio");

  profilePic = document.getElementById("profilePic");

  usersList = document.getElementById("usersList");
  messages = document.getElementById("messages");

  messageInput = document.getElementById("messageInput");
  fileInput = document.getElementById("fileInput");

  chatHeader = document.getElementById("chatHeader");
  userStatus = document.getElementById("userStatus");

  profileList = document.getElementById("profileList");

  proofFile = document.getElementById("proofFile");

  subscriptionStatus = document.getElementById("subscriptionStatus");

  adminUsers = document.getElementById("adminUsers");

  initSupabase();
});

// =========================
// INIT SUPABASE (SAFE)
// =========================

function initSupabase() {
  if (!window.supabase) {
    console.error("Supabase not loaded");
    return;
  }

  const SUPABASE_URL = "https://ysddfrjhxrhxysszqyhs.supabase.co";
  const SUPABASE_KEY = "sb_publishable_BF46Dtj87Dksr2zAvCmm_Q_-ZNzVTSF";

  supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
}

// =========================
// SECTION CONTROL
// =========================

function showSection(id) {
  document.querySelectorAll(".section").forEach((section) => {
    section.classList.add("hidden");
  });

  const target = document.getElementById(id);

  if (target) target.classList.remove("hidden");

  if (id === "profilesSection") loadProfiles();

  if (id === "chatSection") loadUsers();
}

// MAKE GLOBAL
window.showSection = showSection;

// =========================
// LOGIN
// =========================

async function login() {
  const { data, error } = await supabaseClient
    .from("users")
    .select("*")
    .eq("email", loginEmail.value)
    .eq("phone", loginPhone.value)
    .single();

  if (error) {
    alert("Login failed");
    return;
  }

  currentUser = data;

  await setOnline(true);

  alert("Login successful");

  showSection("profilesSection");
}

window.login = login;

// =========================
// REGISTER
// =========================

async function register() {
  let file = profilePic.files[0];
  let picUrl = null;

  if (file) {
    let fileName = "profile_" + Date.now() + file.name;

    await supabaseClient.storage
      .from("profile-pictures")
      .upload(fileName, file);

    picUrl =
      "https://ysddfrjhxrhxysszqyhs.supabase.co" +
      "/storage/v1/object/public/profile-pictures/" +
      fileName;
  }

  const { data, error } = await supabaseClient
    .from("users")
    .insert([
      {
        name: name.value,
        email: email.value,
        phone: phone.value,
        gender: gender.value,
        country: country.value,
        university: university.value,
        career: career.value,
        bio: bio.value,
        profile_pic: picUrl,
        online: true
      }
    ])
    .select()
    .single();

  if (error) {
    alert("Registration failed");
    return;
  }

  currentUser = data;

  alert("Registration successful");
}

window.register = register;

// =========================
// ONLINE STATUS
// =========================

async function setOnline(status) {
  if (!currentUser) return;

  await supabaseClient
    .from("users")
    .update({ online: status })
    .eq("id", currentUser.id);
}

window.onbeforeunload = () => {
  setOnline(false);
};

// =========================
// LOAD USERS
// =========================

async function loadUsers() {
  const { data } = await supabaseClient
    .from("users")
    .select("*")
    .eq("subscription", true);

  usersList.innerHTML = "";

  data.forEach((user) => {
    if (!currentUser) return;
    if (user.id === currentUser.id) return;

    const div = document.createElement("div");

    div.innerHTML = `
            <img src="${user.profile_pic || ""}" class="profile-img">
            ${user.name}
        `;

    div.onclick = () => selectUser(user);

    usersList.appendChild(div);
  });
}

// =========================
// SELECT USER
// =========================

function selectUser(user) {
  selectedUser = user;

  chatHeader.innerText = user.name;

  if (userStatus) {
    if (user.online === true) {
      userStatus.innerHTML = '<span class="online">Online</span>';
    } else {
      userStatus.innerHTML = '<span class="offline">Offline</span>';
    }
  }
}

window.selectUser = selectUser;

// =========================
// SEND MESSAGE
// =========================

async function sendMessage() {
  if (!selectedUser) {
    alert("Select user first");
    return;
  }

  let text = messageInput.value;
  let file = fileInput.files[0];
  let fileUrl = null;

  if (file) {
    let fileName = "chat_" + Date.now() + file.name;

    await supabaseClient.storage.from("chat-files").upload(fileName, file);

    fileUrl =
      "https://ysddfrjhxrhxysszqyhs.supabase.co" +
      "/storage/v1/object/public/chat-files/" +
      fileName;
  }

  await supabaseClient.from("messages").insert([
    {
      sender_id: currentUser.id,
      receiver_id: selectedUser.id,
      text: text,
      file_url: fileUrl
    }
  ]);

  messageInput.value = "";
}

window.sendMessage = sendMessage;

// =========================
// ADMIN LOGIN
// =========================

function adminLogin() {
  const pass = prompt("Enter admin password");

  if (pass === adminPassword) {
    showSection("adminPanel");

    loadAdmin();
  } else {
    alert("Wrong password");
  }
}

window.adminLogin = adminLogin;

// =========================
// LOAD ADMIN
// =========================

async function loadAdmin() {
  const { data } = await supabaseClient.from("users").select("*");

  adminUsers.innerHTML = "";

  data.forEach((user) => {
    adminUsers.innerHTML += `
            <div>
                ${user.name}
                <button onclick="approve('${user.id}')">
                    Approve
                </button>
            </div>
        `;
  });
}

// =========================
// APPROVE USER
// =========================

async function approve(id) {
  const expiry = Date.now() + 7 * 24 * 60 * 60 * 1000;

  await supabaseClient
    .from("users")
    .update({
      subscription: true,
      expiry: expiry
    })
    .eq("id", id);

  alert("User approved");
}

window.approve = approve;