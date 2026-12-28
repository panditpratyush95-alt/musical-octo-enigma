
const $ = id => document.getElementById(id);

let supabaseClient = null;
let resources = [];

const classes = Array.from(
  { length: 12 },
  (_, i) => `Class ${i + 1}`
);

classes.forEach(name => {
  $("classFilter").add(new Option(name, name));
  $("rClass").add(new Option(name, name));
});

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));
}

function renderResources() {
  const query = $("search").value.toLowerCase();
  const selectedClass = $("classFilter").value;
  const selectedSubject = $("subjectFilter").value;
  const selectedType = $("typeFilter").value;

  const filtered = resources.filter(item => {
    const searchable = [
      item.title,
      item.subject,
      item.description,
      item.class_name,
      item.type
    ].join(" ").toLowerCase();

    return (
      searchable.includes(query) &&
      (!selectedClass || item.class_name === selectedClass) &&
      (!selectedSubject || item.subject === selectedSubject) &&
      (!selectedType || item.type === selectedType)
    );
  });

  $("resourceGrid").innerHTML = filtered.map(item => `
    <article class="resource">
      <div class="tag">
        ${escapeHTML(item.class_name)} ·
        ${escapeHTML(item.subject)} ·
        ${escapeHTML(item.type)}
      </div>
      <h3>${escapeHTML(item.title)}</h3>
      <p>${escapeHTML(item.description || "Learning resource")}</p>
      <a href="${escapeHTML(item.file_url)}"
         target="_blank" rel="noopener">
        Open resource ↗
      </a>
    </article>
  `).join("");

  $("empty").hidden = filtered.length > 0;

  $("count") &&
    ($("count").textContent = `${filtered.length} RESOURCES`);

  const subjects = [...new Set(
    resources.map(r => r.subject).filter(Boolean)
  )].sort();

  const previous = $("subjectFilter").value;

  $("subjectFilter").innerHTML =
    '<option value="">All subjects</option>' +
    subjects.map(s =>
      `<option value="${escapeHTML(s)}">${escapeHTML(s)}</option>`
    ).join("");

  $("subjectFilter").value = previous;
}

["search", "classFilter", "subjectFilter", "typeFilter"]
  .forEach(id => $(id).addEventListener("input", renderResources));

$("adminOpen").onclick = () => $("adminDialog").showModal();
$("closeAdmin").onclick = () => $("adminDialog").close();

$("connect").onclick = async () => {
  const url = $("sbUrl").value.trim();
  const key = $("sbKey").value.trim();

  if (!url || !key || !window.supabase) {
    alert("Enter your Supabase URL and public anon key.");
    return;
  }

  supabaseClient = window.supabase.createClient(url, key);

  $("uploadArea").hidden = false;
  await loadResources();
};

async function loadResources() {
  const { data, error } = await supabaseClient
    .from("resources")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    $("uploadStatus").textContent = error.message;
    return;
  }

  resources = data || [];
  renderResources();

  $("adminList").innerHTML = resources.map(item => `
    <div class="admin-item">
      ${escapeHTML(item.title)}
      <button data-id="${escapeHTML(item.id)}">Delete</button>
    </div>
  `).join("");

  $("adminList").querySelectorAll("button").forEach(button => {
    button.onclick = () => deleteResource(button.dataset.id);
  });
}

$("uploadForm").onsubmit = async event => {
  event.preventDefault();

  const file = $("rFile").files[0];

  if (!file || file.size > 25 * 1024 * 1024) {
    $("uploadStatus").textContent =
      "Select a file smaller than 25 MB.";
    return;
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const path = `${crypto.randomUUID()}-${safeName}`;

  $("uploadStatus").textContent = "Uploading...";

  const upload = await supabaseClient.storage
    .from("resources")
    .upload(path, file);

  if (upload.error) {
    $("uploadStatus").textContent = upload.error.message;
    return;
  }

  const { data: publicData } = supabaseClient.storage
    .from("resources")
    .getPublicUrl(path);

  const resource = {
    title: $("rTitle").value.trim(),
    class_name: $("rClass").value,
    subject: $("rSubject").value.trim(),
    type: $("rType").value,
    academic_year: $("rYear").value.trim(),
    description: $("rDesc").value.trim(),
    file_url: publicData.publicUrl,
    storage_path: path
  };

  const result = await supabaseClient
    .from("resources")
    .insert(resource);

  if (result.error) {
    await supabaseClient.storage
      .from("resources").remove([path]);

    $("uploadStatus").textContent = result.error.message;
    return;
  }

  $("uploadForm").reset();
  $("uploadStatus").textContent = "Upload successful!";

  await loadResources();
};

async function deleteResource(id) {
  if (!confirm("Delete this resource?")) return;

  const item = resources.find(
    resource => String(resource.id) === String(id)
  );

  const result = await supabaseClient
    .from("resources")
    .delete()
    .eq("id", id);

  if (result.error) {
    alert(result.error.message);
    return;
  }

  if (item?.storage_path) {
    await supabaseClient.storage
      .from("resources")
      .remove([item.storage_path]);
  }

  await loadResources();
}

renderResources();
