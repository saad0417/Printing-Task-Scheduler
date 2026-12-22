const example = [
  { name: "Report", arrival: 2, pages: 3 },
  { name: "Notes", arrival: 0, pages: 4 },
  { name: "Slides", arrival: 2, pages: 2 },
  { name: "Cover", arrival: 12, pages: 2 }
];
const colors = ["#86d6c1", "#ffa584", "#f6ce71", "#bcb7ee", "#97c8eb", "#f0aec6"];

// Stable sorting keeps the queue order when arrival times match.
function schedule(queue) {
  const order = queue.map(job => ({ ...job }));
  order.sort((a, b) => a.arrival - b.arrival);

  let time = 0;
  let idle = 0;
  let totalWait = 0;
  for (const job of order) {
    job.start = Math.max(time, job.arrival);
    job.finish = job.start + job.pages;
    job.wait = job.start - job.arrival;
    job.gap = job.start - time;
    idle += job.gap;
    totalWait += job.wait;
    time = job.finish;
  }
  const average = order.length ? totalWait / order.length : 0;
  return { order, idle, average };
}

const form = document.querySelector("form");
const fields = form.elements;
const queueTable = document.querySelector("#jobs");
const runButton = document.querySelector("#run");
const output = document.querySelector("#output");
const promptText = document.querySelector("#prompt");
let jobs = [];
let nextColor = 0;

// Use plain text for all job names, including names that contain angle brackets.
function addRow(table, color, values) {
  const row = table.insertRow();
  row.style.setProperty("--color", color);
  for (const value of values) {
    row.insertCell().textContent = value;
  }
  return row;
}

function hideResults() {
  output.hidden = true;
  promptText.hidden = false;
  promptText.textContent = jobs.length
    ? "Run the simulation to see the new schedule."
    : "Add a job or load the example to get started.";
}

// Use the same validation rules for new jobs and edits.
function addField(row, job, field, label) {
  const input = fields[field].cloneNode();
  input.value = job[field];
  input.setAttribute("aria-label", label + " for " + job.name);
  input.oninput = () => {
    job[field] = input.value === "" ? "" : input.valueAsNumber;
    hideResults();
  };
  row.insertCell().append(input);
}

function addOrderMenu(row, job, index) {
  const menu = document.createElement("select");
  menu.setAttribute("aria-label", "Swap position of " + job.name);
  jobs.forEach((other, position) => {
    const name = position === index ? "" : " · " + other.name;
    menu.add(new Option(position + 1 + name));
  });
  menu.selectedIndex = index;
  menu.disabled = jobs.length === 1;

  // Exchange the two jobs with all their details.
  menu.onchange = () => {
    const target = menu.selectedIndex;
    jobs[index] = jobs[target];
    jobs[target] = job;
    showQueue();
    queueTable.rows[target].querySelector("select").focus();
  };
  row.insertCell().append(menu);
}

function showQueue() {
  queueTable.replaceChildren();
  jobs.forEach((job, index) => {
    const row = addRow(queueTable, job.color, [job.name]);
    addField(row, job, "arrival", "Arrival time");
    addField(row, job, "pages", "Pages");
    addOrderMenu(row, job, index);

    const remove = document.createElement("button");
    remove.textContent = "×";
    remove.setAttribute("aria-label", "Remove " + job.name);
    remove.onclick = () => {
      jobs.splice(index, 1);
      showQueue();
    };
    row.insertCell().append(remove);
  });

  document.querySelector("#count").textContent = jobs.length;
  document.querySelector("#empty").hidden = jobs.length > 0;
  document.querySelector("#hint").hidden = jobs.length < 2;
  runButton.disabled = jobs.length === 0;
  hideResults();
}

// Use the duration for the bar width and leave room for the time labels.
function addBlock(track, name, start, end, color = "") {
  const block = document.createElement("div");
  const digits = String(end).length;
  block.style.flexGrow = end - start;
  block.style.background = color;
  block.style.minWidth = Math.max(7, 2 * digits + 1) + "ch";
  block.title = name + " (" + start + "–" + end + ")";

  const label = document.createElement("span");
  label.textContent = name;
  const tick = document.createElement("small");
  tick.textContent = start;
  block.append(label, tick);
  track.append(block);
}

// Draw the schedule and results before the CSS animation starts.
function simulate(play = false) {
  const { order, idle, average } = schedule(jobs);
  const track = document.createElement("div");
  track.className = play ? "track playing" : "track";
  const timings = document.querySelector("#timings");
  timings.replaceChildren();

  for (const job of order) {
    if (job.gap > 0) {
      addBlock(track, "Idle", job.start - job.gap, job.start);
    }
    addBlock(track, job.name, job.start, job.finish, job.color);
    addRow(timings, job.color, [job.name, job.arrival, job.start, job.finish, job.wait]);
  }

  const end = document.createElement("small");
  end.textContent = order.at(-1).finish;
  track.append(end);
  const timeline = document.querySelector("#timeline");
  timeline.replaceChildren(track);
  document.querySelector("#order").textContent = order.map(job => job.name).join(" → ");
  document.querySelector("#average").textContent = average.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: false
  });
  document.querySelector("#idle").textContent = idle;
  promptText.hidden = true;
  output.hidden = false;
  timeline.scrollLeft = 0;
  document.querySelector(".timing-scroll").scrollLeft = 0;
}

// Some browsers accept tiny fractions even when step is set to 1.
function validNumbers(container) {
  for (const input of container.querySelectorAll('input[type="number"]')) {
    if (!input.reportValidity()) return false;
    if (!Number.isInteger(input.valueAsNumber)) {
      input.setCustomValidity("Enter a whole number.");
      input.reportValidity();
      input.setCustomValidity("");
      return false;
    }
  }
  return true;
}

form.onsubmit = event => {
  event.preventDefault();
  if (!validNumbers(form)) return;
  jobs.push({
    name: fields.jobName.value.trim(),
    arrival: fields.arrival.valueAsNumber,
    pages: fields.pages.valueAsNumber,
    color: colors[nextColor % colors.length]
  });
  nextColor++;
  showQueue();
  form.reset();
  fields.jobName.focus();
};

runButton.onclick = () => {
  if (!validNumbers(queueTable)) return;
  simulate(true);

  const results = document.querySelector(".results");
  if (window.innerWidth <= 850 || results.getBoundingClientRect().top < 0) {
    results.scrollIntoView({ block: "start" });
  }
};

// Copy the example values so users can edit and reload them.
function resetQueue(source = []) {
  jobs = source.map((job, index) => ({ ...job, color: colors[index] }));
  nextColor = jobs.length;
  form.reset();
  showQueue();
  if (jobs.length) simulate();
}

document.querySelector("#reset").onclick = () => resetQueue();
document.querySelector("#example").onclick = () => resetQueue(example);
resetQueue(example);
