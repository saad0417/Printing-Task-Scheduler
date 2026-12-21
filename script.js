// Keep the example in entry order, including a tie and a later idle gap.
const example = [
  { name: "Report", arrival: 2, pages: 3 },
  { name: "Notes",  arrival: 0, pages: 4 },
  { name: "Slides", arrival: 2, pages: 2 },
  { name: "Cover",  arrival: 12, pages: 2 }
];
const colors = ["#86d6c1", "#ffa584", "#f6ce71", "#bcb7ee", "#97c8eb", "#f0aec6"];
let jobs = [];
let nextColor = 0;

// Sort a copy by arrival, using the current queue order to break ties.
function schedule(queue) {
  const order = queue.map((job, index) => ({ ...job, index }));
  order.sort((a, b) => a.arrival - b.arrival || a.index - b.index);

  // Start at time zero and finish each job before taking the next one.
  let time = 0;
  let idle = 0;
  let totalWait = 0;
  for (const job of order) {
    job.start = Math.max(time, job.arrival);
    job.finish = job.start + job.pages;
    job.wait = job.start - job.arrival;
    job.gap = job.start - time;

    // A gap is time spent waiting for the next job to arrive.
    idle += job.gap;
    totalWait += job.wait;
    time = job.finish;
  }

  // Divide only when there are jobs in the queue.
  const average = order.length ? totalWait / order.length : 0;
  return { order, idle, average };
}

// Find the controls that are reused when the queue changes.
const form = document.querySelector("form");
const run = document.querySelector("#run");
const output = document.querySelector("#output");
const promptText = document.querySelector("#prompt");

// Use text cells so a job name is always displayed as plain text.
function addRow(table, color, values) {
  const row = table.insertRow();
  row.style.setProperty("--color", color);
  for (const value of values) {
    row.insertCell().textContent = value;
  }
  return row;
}

// Copy the add form's number fields so edits follow the same validation rules.
function addField(row, job, field, label) {
  const input = form.elements[field].cloneNode();
  input.value = job[field];
  input.setAttribute("aria-label", label + " for " + job.name);
  input.oninput = () => {
    job[field] = input.value === "" ? "" : input.valueAsNumber;
    hideResults();
  };
  row.insertCell().append(input);
}

// List each available position with the name of the job currently there.
function addOrderMenu(row, job, index) {
  const menu = document.createElement("select");
  menu.setAttribute("aria-label", "Swap position of " + job.name);
  menu.disabled = jobs.length === 1;
  jobs.forEach((other, position) => {
    const name = position === index ? "" : " · " + other.name;
    menu.add(new Option(position + 1 + name));
  });
  menu.selectedIndex = index;

  // Exchange whole jobs so their times, page counts and colors stay with them.
  menu.onchange = () => {
    const target = menu.selectedIndex;
    jobs[index] = jobs[target];
    jobs[target] = job;
    showQueue();
    document.querySelector("#jobs").rows[target].querySelector("select").focus();
  };
  row.insertCell().append(menu);
}

// Rebuild the queue with editable rows and a remove button for each job.
function showQueue() {
  const table = document.querySelector("#jobs");
  table.replaceChildren();
  jobs.forEach((job, index) => {
    const row = addRow(table, job.color, [job.name]);
    addField(row, job, "arrival", "Arrival time");
    addField(row, job, "pages", "Pages");
    addOrderMenu(row, job, index);

    // Remove only the chosen job, then renumber the positions.
    const remove = document.createElement("button");
    remove.textContent = "×";
    remove.setAttribute("aria-label", "Remove " + job.name);

    remove.onclick = () => {
      jobs.splice(index, 1);
      showQueue();
    };
    row.insertCell().append(remove);
  });

  // Keep the controls in sync with the number of jobs.
  document.querySelector("#count").textContent = jobs.length;
  document.querySelector("#empty").hidden = jobs.length > 0;
  document.querySelector("#hint").hidden = jobs.length < 2;
  run.disabled = jobs.length === 0;
  hideResults();
}

// Hide the old schedule without interrupting an edit in progress.
function hideResults() {
  output.hidden = true;
  promptText.hidden = false;
  promptText.textContent = run.disabled
    ? "Add a job or load the example to get started."
    : "Run the simulation to see the new schedule.";
}

// Give each time interval a label, a start tick and a width based on duration.
function addBlock(track, name, start, end, color) {
  const block = document.createElement("div");
  block.style.flexGrow = end - start;
  if (color) block.style.background = color;
  block.title = name + " (" + start + "–" + end + ")";

  // Leave enough room for two large time labels at the end of the chart.
  const digits = String(end).length;
  block.style.minWidth = Math.max(7, 2 * digits + 1) + "ch";
  const label = document.createElement("span");
  label.textContent = name;
  const tick = document.createElement("small");
  tick.textContent = start;
  block.append(label, tick);
  track.append(block);
}

// Calculate everything first. CSS handles playback on the new track.
function simulate(play) {
  const result = schedule(jobs);
  const track = document.createElement("div");
  track.className = play ? "track playing" : "track";
  const table = document.querySelector("#timings");
  table.replaceChildren();

  // Put idle blocks before jobs, and list timings in execution order.
  for (const job of result.order) {
    if (job.gap > 0) {
      addBlock(track, "Idle", job.start - job.gap, job.start, "");
    }
    addBlock(track, job.name, job.start, job.finish, job.color);
    addRow(table, job.color, [job.name, job.arrival, job.start, job.finish, job.wait]);
  }

  // Mark the final finish time and display the summary.
  const end = document.createElement("small");
  end.textContent = result.order.at(-1).finish;
  track.append(end);
  const timeline = document.querySelector("#timeline");
  timeline.replaceChildren(track);
  document.querySelector("#order").textContent = result.order.map(job => job.name).join(" → ");

  // Round the displayed decimal average, including halfway values like 0.075.
  document.querySelector("#average").textContent = result.average.toLocaleString("en-US", {
    minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false
  });
  document.querySelector("#idle").textContent = result.idle;
  promptText.hidden = true;
  output.hidden = false;

  // Show the first job again after scrolling a long schedule sideways.
  timeline.scrollLeft = 0;
  document.querySelector(".timing-scroll").scrollLeft = 0;
}

// Browsers may accept tiny fractions even with step="1". Check the actual number.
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

// Add the new job only after all fields pass validation.
form.onsubmit = event => {
  event.preventDefault();
  if (!validNumbers(form)) return;
  const fields = form.elements;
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

// Ask the browser to flag any unfinished or invalid edit before running.
run.onclick = () => {
  if (!validNumbers(document.querySelector("#jobs"))) return;
  simulate(true);

  // A long queue or stacked phone layout can put playback offscreen.
  const results = document.querySelector(".results");
  if (window.innerWidth <= 850 || results.getBoundingClientRect().top < 0) {
    results.scrollIntoView({ block: "start" });
  }
};

// Clear the queue, inputs and displayed results.
document.querySelector("#reset").onclick = () => {
  jobs = [];
  nextColor = 0;
  form.reset();
  showQueue();
};

// Copy each example job so editing it never changes the original example.
function loadExample() {
  jobs = example.map((job, index) => ({ ...job, color: colors[index] }));
  nextColor = jobs.length;
  form.reset();
  showQueue();
  simulate(false);
}

document.querySelector("#example").onclick = loadExample;
loadExample();
