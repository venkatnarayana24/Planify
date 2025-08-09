// ---------------- Firebase Setup ----------------
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore, doc, setDoc, getDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBeD64BTLEulWxoH6ZmrA5XE2THZcubid8",
  authDomain: "planify-bb9f6.firebaseapp.com",
  projectId: "planify-bb9f6",
  storageBucket: "planify-bb9f6.appspot.com",
  messagingSenderId: "209065985144",
  appId: "1:209065985144:web:e367863991c5335221598d",
  measurementId: "G-4497KK42GL"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// ---------------- Static data (feature rotator) ----------------
const features = [
  "Organize your day effortlessly",
  "Track goals with precision",
  "Collaborate with your team",
  "Stay focused with reminders"
];
const colors = ["#ff4d4d", "#ffcc00", "#4dff4d", "#00ccff", "#b366ff"];
let featureIndex = 0;
function changeFeatureOnce() {
  const featureBox = document.getElementById("featureBox");
  if (!featureBox) return;
  featureBox.innerHTML = `<span>${features[featureIndex]}</span>`;
  featureBox.style.boxShadow = `0 0 25px ${colors[featureIndex % colors.length]}`;
  featureBox.style.borderColor = colors[featureIndex % colors.length];
  featureIndex = (featureIndex + 1) % features.length;
}

// ---------------- DOM-ready code (safe) ----------------
document.addEventListener("DOMContentLoaded", () => {
  // --- Bootstrap tooltips (if any)
  const tooltipTriggerList = document.querySelectorAll('[data-bs-toggle="tooltip"]');
  tooltipTriggerList.forEach(el => new bootstrap.Tooltip(el));

  // --- Modal open buttons (login/signup)
  const loginBtn = document.getElementById("loginBtn");
  const signupBtn = document.getElementById("signupBtn");
  const loginModalEl = document.getElementById("loginModal");
  const signupModalEl = document.getElementById("signupModal");

  if (loginBtn && loginModalEl) {
    loginBtn.addEventListener("click", () => {
      new bootstrap.Modal(loginModalEl).show();
    });
  }
  if (signupBtn && signupModalEl) {
    signupBtn.addEventListener("click", () => {
      new bootstrap.Modal(signupModalEl).show();
    });
  }

  // --- Feature rotator
  changeFeatureOnce();
  setInterval(changeFeatureOnce, 3000);

  // --- Live location button (if present)
  const getLocationBtn = document.getElementById("getLocationBtn");
  const locationField = document.getElementById("locationField");
  if (getLocationBtn && locationField) {
    getLocationBtn.addEventListener("click", () => {
      if (!navigator.geolocation) {
        locationField.value = "Geolocation not supported";
        return;
      }
      getLocationBtn.disabled = true;
      navigator.geolocation.getCurrentPosition(
        pos => {
          const lat = pos.coords.latitude;
          const lon = pos.coords.longitude;
          fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`)
            .then(r => r.json())
            .then(data => {
              const { city, town, village, state, country } = data.address || {};
              const locationName = [city || town || village, state, country].filter(Boolean).join(", ");
              locationField.value = locationName || "Location not found";
            })
            .catch(() => {
              locationField.value = "Unable to fetch location";
            })
            .finally(() => {
              getLocationBtn.disabled = false;
            });
        },
        () => {
          locationField.value = "Permission denied or unavailable";
          getLocationBtn.disabled = false;
        },
        { enableHighAccuracy: false, timeout: 10000 }
      );
    });
  }

  // --- Password strength (signup)
  const signupPassword = document.getElementById("signupPassword");
  const passwordStrength = document.getElementById("passwordStrength");
  if (signupPassword && passwordStrength) {
    signupPassword.addEventListener("input", () => {
      const val = signupPassword.value;
      let strength = "", color = "";
      if (val.length < 6) { strength = "Weak"; color = "red"; }
      else if (/[A-Z]/.test(val) && /[a-z]/.test(val) && /[0-9]/.test(val) && /[^A-Za-z0-9]/.test(val)) { strength = "Strong"; color = "green"; }
      else { strength = "Medium"; color = "orange"; }
      passwordStrength.textContent = `Strength: ${strength}`;
      passwordStrength.style.color = color;
    });
  }

  // --- Password view toggles (all pages)
  document.querySelectorAll('.password-toggle').forEach(btn => {
    btn.addEventListener("click", () => {
      const input = btn.previousElementSibling;
      if (!input) return;
      input.type = input.type === "password" ? "text" : "password";
      btn.textContent = input.type === "password" ? "👁️" : "🙈";
    });
  });

  // --- Signup form listener
  const signupForm = document.querySelector("#signupModal form");
  if (signupForm) {
    signupForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      const inputs = this.querySelectorAll("input");
      const [name, email, age, phone, location, password] = Array.from(inputs).map(i => i.value.trim());

      if (!name || !email || !age || !phone || !location || !password) {
        alert("Please fill in all required fields.");
        return;
      }
      if (passwordStrength && passwordStrength.textContent.includes("Weak")) {
        alert("Your password is too weak.");
        return;
      }

      try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await setDoc(doc(db, "users", userCredential.user.uid), {
          name, email, age, phone, location, points: 0
        });
        alert("Sign-up successful! Please log in.");
        bootstrap.Modal.getInstance(signupModalEl).hide();
        this.reset();
        if (passwordStrength) passwordStrength.textContent = "";
      } catch (err) {
        console.error("Signup error:", err);
        alert(err.message || "Sign-up failed.");
      }
    });
  }

  // --- Login form listener
 const loginForm = document.querySelector("#loginModal form");
if (loginForm) {
  loginForm.addEventListener("submit", async function (e) {
    e.preventDefault();
    const emailInput = this.querySelector('input[type="email"]');
    const passwordInput = this.querySelector('input[type="password"]');
    const email = emailInput ? emailInput.value.trim() : "";
    const password = passwordInput ? passwordInput.value : "";

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const docSnap = await getDoc(doc(db, "users", userCredential.user.uid));
      if (docSnap.exists()) {
        const userData = docSnap.data();
        if (userData.points === undefined) userData.points = 0;
        localStorage.setItem("loggedInUser", JSON.stringify(userData));
        window.location.href = "home.html";
      } else {
        alert("User data not found in database.");
      }
    } catch (err) {
      console.error("Login error:", err);
      alert(err.message || "Login failed.");
    }
  });
}


  // --- Navbar user info & logout (works on all pages)
  const userInfoEl = document.getElementById("userInfo");
  const logoutBtn = document.getElementById("logoutBtn");
  const loggedInUser = JSON.parse(localStorage.getItem("loggedInUser"));

  // if page requires login (not index), redirect to index if not logged in
  const onIndex = window.location.pathname.endsWith("index.html") || window.location.pathname === "/" || window.location.pathname.endsWith("index.htm");
  if (!loggedInUser && !onIndex) {
    // redirect to login page
    window.location.href = "index.html";
    return;
  }

  if (loggedInUser && userInfoEl) {
    userInfoEl.textContent = `${loggedInUser.name || "User"} | Points: ${loggedInUser.points ?? 0}`;
    userInfoEl.style.cursor = "pointer";
    userInfoEl.addEventListener("click", () => {
      window.location.href = "user-settings.html";
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      // clear storage & sign out, redirect to index immediately
      localStorage.removeItem("loggedInUser");
      // attempt Firebase sign out but don't wait
      signOut(auth).catch(err => console.warn("signOut failed:", err));
      window.location.replace("index.html");
    });
  }

  // --- nav hover small UX
  document.querySelectorAll(".nav-link, #userInfo").forEach(link => {
    link.style.cursor = "pointer";
    link.addEventListener("mouseenter", () => link.classList.add("bg-primary", "text-white"));
    link.addEventListener("mouseleave", () => link.classList.remove("bg-primary", "text-white"));
  });
}); // DOMContentLoaded
