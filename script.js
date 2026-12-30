
// ===================================
// SUPABASE CONNECTION
// ===================================

const SUPABASE_URL = "https://qtndxjbcvrowxvxrpxgc.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_Rh5CNr8xUYFcqsZjwg4ooQ_CZ7aP-cs";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);


// ===================================
// CUSTOMER REGISTRATION
// ===================================

const signupForm = document.getElementById("signupForm");

if (signupForm) {
    signupForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const email = document.getElementById("signupEmail").value.trim();
        const password = document.getElementById("signupPassword").value;
        const message = document.getElementById("authMessage");

        message.textContent = "Creating account...";

        const { error } = await supabaseClient.auth.signUp({
            email,
            password,
            options: {
                emailRedirectTo: window.location.origin + window.location.pathname
            }
        });

        if (error) {
            message.textContent = error.message;
            return;
        }

        message.textContent =
            "Account created! Please verify your email.";
        
        signupForm.reset();
    });
}


// ===================================
// CUSTOMER LOGIN
// ===================================

const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const email = document.getElementById("loginEmail").value.trim();
        const password = document.getElementById("loginPassword").value;
        const message = document.getElementById("authMessage");

        message.textContent = "Logging in...";

        const { error } = await supabaseClient.auth.signInWithPassword({
            email,
            password
        });

        if (error) {
            message.textContent = error.message;
            return;
        }

        window.location.href = "dashboard.html";
    });
}


// ===================================
// DASHBOARD ACCESS PROTECTION
// ===================================

if (window.location.pathname.endsWith("/dashboard.html")) {

    async function checkCustomerLogin() {
        const { data, error } = await supabaseClient.auth.getUser();

        if (error || !data.user) {
            window.location.replace("index.html");
            return;
        }

        const welcomeMessage = document.getElementById("welcomeMessage");

        if (welcomeMessage) {
            welcomeMessage.textContent =
                "Welcome, " + data.user.email + "!";
        }
    }

    checkCustomerLogin();
}


// ===================================
// CUSTOMER LOGOUT
// ===================================

const logoutButton = document.getElementById("logoutButton");

if (logoutButton) {
    logoutButton.addEventListener("click", async function () {
        const { error } = await supabaseClient.auth.signOut();

        if (error) {
            alert(error.message);
            return;
        }

        window.location.replace("index.html");
    });
}

// ===================================
// SAVE AND LOAD BIRTHDAY SETTINGS
// ===================================

const birthdaySettingsForm = document.getElementById(
    "birthdaySettingsForm"
);

if (birthdaySettingsForm) {
    async function loadBirthdaySettings() {
        const { data: userData, error: userError } =
            await supabaseClient.auth.getUser();

        if (userError || !userData.user) {
            window.location.replace("index.html");
            return;
        }

        const { data, error } = await supabaseClient
            .from("customer_settings")
            .select("recipient_name")
            .eq("user_id", userData.user.id)
            .maybeSingle();

        if (error) {
            document.getElementById("settingsMessage").textContent =
                "Could not load your settings: " + error.message;
            return;
        }

        if (data) {
            document.getElementById("recipientName").value =
                data.recipient_name || "";
        }
    }

    loadBirthdaySettings();

    birthdaySettingsForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const recipientName = document
            .getElementById("recipientName").value.trim();

        const message = document.getElementById("settingsMessage");

        if (!recipientName) {
            message.textContent = "Please enter the birthday person's name.";
            return;
        }

        message.textContent = "Saving your birthday details...";

        const { data: userData, error: userError } =
            await supabaseClient.auth.getUser();

        if (userError || !userData.user) {
            message.textContent = "Please log in again.";
            window.location.replace("index.html");
            return;
        }

        const birthdayPassword =
    document.getElementById("birthdayPassword").value;

if (!birthdayPassword) {
    message.textContent = "Please enter a birthday password.";
    return;
}

const salt = crypto.getRandomValues(new Uint8Array(16));

const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(birthdayPassword),
    "PBKDF2",
    false,
    ["deriveBits"]
);

const hashBuffer = await crypto.subtle.deriveBits(
    {
        name: "PBKDF2",
        salt: salt,
        iterations: 310000,
        hash: "SHA-256"
    },
    key,
    256
);

const toHex = bytes =>
    Array.from(bytes).map(b =>
        b.toString(16).padStart(2, "0")
    ).join("");

const passwordHash =
    "pbkdf2$310000$" + toHex(salt) + "$" +
    toHex(new Uint8Array(hashBuffer));

const { error } = await supabaseClient
    .from("customer_settings")
    .update({
        recipient_name: recipientName,
        password_hash: passwordHash,
        updated_at: new Date().toISOString()
    })
    .eq("user_id", userData.user.id);

        if (error) {
            message.textContent = "Error saving: " + error.message;
            return;
        }

        message.textContent = "Birthday details saved successfully! 🎉";
    });
}


// =====================================
// CUSTOMER PHOTO UPLOAD
// =====================================

const photoUploadForm = document.getElementById("photoUploadForm");

if (photoUploadForm) {
    photoUploadForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const photoStatus = document.getElementById("photoStatus");
        photoStatus.textContent = "Uploading photos...";

        try {
            const { data: authData, error: authError } =
                await supabaseClient.auth.getUser();

            if (authError || !authData.user) {
                throw new Error("Please log in again.");
            }

            const user = authData.user;

            
const { data: settings, error: settingsError } =
    await supabaseClient
        .from("customer_settings")
        .select("photo_paths")
        .eq("user_id", user.id)
        .maybeSingle();

if (settingsError) throw settingsError;

const photoPaths = Array.isArray(settings?.photo_paths)
    ? [...settings.photo_paths]
    : [];


            for (let i = 1; i <= 5; i++) {
                const fileInput = document.getElementById("photo" + i);
                const file = fileInput.files[0];

                if (!file) continue;

                if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
                    throw new Error("Photo " + i + " must be JPG, PNG or WEBP.");
                }

                if (file.size > 5 * 1024 * 1024) {
                    throw new Error("Photo " + i + " exceeds the 5 MB limit.");
                }

                const extension = {
                    "image/jpeg": "jpg",
                    "image/png": "png",
                    "image/webp": "webp"
                }[file.type];

                const filePath = user.id + "/photo" + i + "." + extension;

                const { error: uploadError } =
                    await supabaseClient.storage
                        .from("customer-photos")
                        .upload(filePath, file, {
                            upsert: true,
                            contentType: file.type
                        });

                if (uploadError) throw uploadError;

                photoPaths[i - 1] = filePath;
            }

            
const { error: saveError } = await supabaseClient
    .from("customer_settings")
    .upsert(
        {
            user_id: user.id,
            photo_paths: photoPaths
        },
        { onConflict: "user_id" }
    );

            if (saveError) throw saveError;

            photoStatus.textContent = "Photos uploaded successfully!";

        } catch (error) {
            photoStatus.textContent = "Error: " + error.message;
        }
    });
}



// =====================================
// CUSTOMER SONG UPLOAD
// =====================================

const songUploadForm = document.getElementById("songUploadForm");

if (songUploadForm) {
    songUploadForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const songStatus = document.getElementById("songStatus");
        const songFile = document.getElementById("songFile").files[0];

        try {
            if (!songFile) {
                throw new Error("Please select an MP3 song first.");
            }

            if (songFile.type !== "audio/mpeg") {
                throw new Error("Please upload an MP3 file only.");
            }

            if (songFile.size > 20 * 1024 * 1024) {
                throw new Error("Song size must not exceed 20 MB.");
            }

            songStatus.textContent = "Uploading your song...";

            const { data: authData, error: authError } =
                await supabaseClient.auth.getUser();

            if (authError || !authData.user) {
                throw new Error("Please log in again.");
            }

            const user = authData.user;

            const filePath = user.id + "/birthday-song.mp3";

            const { error: uploadError } =
                await supabaseClient.storage
                    .from("customer-songs")
                    .upload(filePath, songFile, {
                        upsert: true,
                        contentType: "audio/mpeg"
                    });

            if (uploadError) throw uploadError;

            const { error: saveError } = await supabaseClient
                .from("customer_settings")
                .update({ song_path: filePath })
                .eq("user_id", user.id);

            if (saveError) throw saveError;

            songStatus.textContent = "Birthday song uploaded successfully! 🎵";

        } catch (error) {
            songStatus.textContent = "Error: " + error.message;
        }
    });
}


// =====================================
// CUSTOMER MEDIA PREVIEW
// =====================================

async function loadCustomerMediaPreview() {
    const photoPreview = document.getElementById("photoPreview");
    const photoStatus = document.getElementById("photoPreviewStatus");
    const songPlayer = document.getElementById("songPlayer");
    const songStatus = document.getElementById("songPreviewStatus");

    if (!photoPreview || !songPlayer) return;

    try {
        const { data: authData, error: authError } =
            await supabaseClient.auth.getUser();

        if (authError || !authData.user) {
            throw new Error("Please log in again.");
        }

        const user = authData.user;

        const { data: settings, error: settingsError } =
            await supabaseClient
                .from("customer_settings")
                .select("photo_paths, song_path")
                .eq("user_id", user.id)
                .maybeSingle();

        if (settingsError) throw settingsError;

        // LOAD PHOTO PREVIEWS

        photoPreview.innerHTML = "";

        const photoPaths = Array.isArray(settings?.photo_paths)
            ? settings.photo_paths
            : [];

        
for (let i = 0; i < photoPaths.length; i++) {
    const path = photoPaths[i];
    if (!path) continue;

    const { data, error } =
        await supabaseClient.storage
            .from("customer-photos")
            .createSignedUrl(path, 3600);

    if (error) throw error;

    const photoContainer = document.createElement("div");
    photoContainer.style.display = "flex";
    photoContainer.style.flexDirection = "column";
    photoContainer.style.gap = "6px";

    const img = document.createElement("img");
    img.src = data.signedUrl;
    img.alt = "Birthday memory photo";
    img.style.width = "120px";
    img.style.height = "120px";
    img.style.objectFit = "cover";
    img.style.borderRadius = "10px";

    const deleteButton = document.createElement("button");
    deleteButton.textContent = "Delete Photo";
    deleteButton.type = "button";

    deleteButton.addEventListener("click", async function() {
        if (!confirm("Are you sure you want to delete this photo?")) {
            return;
        }

        try {
            const { error: removeError } =
                await supabaseClient.storage
                    .from("customer-photos")
                    .remove([path]);

            if (removeError) throw removeError;

            const updatedPaths = [...photoPaths];
            updatedPaths[i] = null;

            const { error: saveError } = await supabaseClient
                .from("customer_settings")
                .update({ photo_paths: updatedPaths })
                .eq("user_id", user.id);

            if (saveError) throw saveError;

            photoStatus.textContent = "Photo deleted successfully!";

            await loadCustomerMediaPreview();

        } catch (error) {
            photoStatus.textContent = "Delete error: " + error.message;
        }
    });

    photoContainer.appendChild(img);
    photoContainer.appendChild(deleteButton);
    photoPreview.appendChild(photoContainer);
}


        photoStatus.textContent = photoPaths.length
            ? "Your uploaded photos are ready!"
            : "No photos uploaded yet.";

        // LOAD SONG PREVIEW

        if (settings?.song_path) {
            const { data, error } =
                await supabaseClient.storage
                    .from("customer-songs")
                    .createSignedUrl(settings.song_path, 3600);

            if (error) throw error;

            songPlayer.src = data.signedUrl;
            songPlayer.style.display = "block";
            songStatus.textContent = "Your uploaded song is ready!";
        } else {
            songPlayer.style.display = "none";
            songStatus.textContent = "No song uploaded yet.";
        }

    } catch (error) {
        photoStatus.textContent = "Preview error: " + error.message;
        songStatus.textContent = "Preview unavailable.";
    }
}

// Load previews when dashboard opens
if (document.getElementById("photoPreview")) {
    loadCustomerMediaPreview();
}


// =====================================
// CUSTOMER WEBSITE ACCESS TOKEN
// =====================================

const generateTokenButton =
    document.getElementById("generateTokenButton");

if (generateTokenButton) {
    generateTokenButton.addEventListener("click", async function () {
        const status = document.getElementById("tokenStatus");
        const result = document.getElementById("tokenResult");
        const tokenInput = document.getElementById("websiteToken");

        generateTokenButton.disabled = true;
        status.textContent = "Generating your secure website token...";

        try {
            const { data: authData, error: authError } =
                await supabaseClient.auth.getUser();

            if (authError || !authData.user) {
                throw new Error("Please log in again.");
            }

            // Generate a random, private access token.
            const randomBytes = crypto.getRandomValues(
                new Uint8Array(32)
            );

            const token = Array.from(randomBytes)
                .map(byte => byte.toString(16).padStart(2, "0"))
                .join("");

            // Store only its SHA-256 hash.
            const hashBuffer = await crypto.subtle.digest(
                "SHA-256",
                new TextEncoder().encode(token)
            );

            const tokenHash = Array.from(new Uint8Array(hashBuffer))
                .map(byte => byte.toString(16).padStart(2, "0"))
                .join("");

            const user = authData.user;

            // Revoke previous active tokens for this customer.
            const { error: revokeError } = await supabaseClient
                .from("customer_site_tokens")
                .update({ revoked_at: new Date().toISOString() })
                .eq("user_id", user.id)
                .is("revoked_at", null);

            if (revokeError) throw revokeError;

            // Save the new token hash.
            const { error: insertError } = await supabaseClient
                .from("customer_site_tokens")
                .insert({
                    user_id: user.id,
                    token_hash: tokenHash
                });

            if (insertError) throw insertError;

            tokenInput.value = token;
            result.hidden = false;

            status.textContent =
                "Your website token was generated successfully!";

        } catch (error) {
            status.textContent = "Error: " + error.message;
        } finally {
            generateTokenButton.disabled = false;
        }
    });
}


// =====================================
// COPY WEBSITE ACCESS TOKEN
// =====================================

const copyTokenButton =
    document.getElementById("copyTokenButton");

if (copyTokenButton) {
    copyTokenButton.addEventListener("click", async function () {
        const tokenInput = document.getElementById("websiteToken");
        const status = document.getElementById("tokenStatus");

        try {
            await navigator.clipboard.writeText(tokenInput.value);
            status.textContent = "Token copied successfully!";
        } catch (error) {
            status.textContent =
                "Copy failed. Please copy the token manually.";
        }
    });
}



