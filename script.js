let trips = JSON.parse(localStorage.getItem("wayfarer-trips-v1")) || [];
let currentTrip = null;


function saveTrips() {
  localStorage.setItem("wayfarer-trips-v1", JSON.stringify(trips));
}


function money(amount) {
  return "₹" + Number(amount || 0).toLocaleString("en-IN");
}


function findTrip(id) {
  return trips.find(trip => trip.id === id);
}


function totalSpent(trip) {
  let total = 0;
  trip.expenses.forEach(expense => total += Number(expense.amount));
  return total;
}


function status(trip) {
  let today = new Date().toISOString().slice(0, 10);
  if (today < trip.startDate) return "Upcoming";
  if (today > trip.endDate) return "Completed";
  return "Ongoing";
}


function tripCard(trip) {
  return `
    <article class="trip-card">
      <div class="trip-cover">
        <span class="cover-emoji">🌍</span>
        <button class="favorite-button" data-action="favorite" data-id="${trip.id}">
          ${trip.favorite ? "♥" : "♡"}
        </button>
      </div>
      <div class="trip-card-body">
        <h3>${trip.name}</h3>
        <p class="destination">📍 ${trip.destination}</p>
        <p>${trip.startDate} to ${trip.endDate}</p>
        <p>${trip.travelers} traveler(s) · ${money(trip.budget)}</p>
        <p><span class="status-badge">${status(trip)}</span></p>
        <button class="mini-button" data-action="details" data-id="${trip.id}">Details</button>
        <button class="mini-button danger" data-action="delete" data-id="${trip.id}">Delete</button>
      </div>
    </article>`;
}


function showTrips() {
  let search = document.getElementById("tripSearch").value.toLowerCase();
  let filter = document.getElementById("tripFilter").value;
  let favoriteOnly = document.getElementById("favoriteOnly").checked;
  let filtered = trips.filter(trip => {
    let matchesText = trip.name.toLowerCase().includes(search) ||
      trip.destination.toLowerCase().includes(search);
    let matchesStatus = filter === "all" || status(trip).toLowerCase() === filter;
    return matchesText && matchesStatus && (!favoriteOnly || trip.favorite);
  });

  document.getElementById("allTrips").innerHTML =
    filtered.map(tripCard).join("") || "<p>No trips found. Create one!</p>";

  document.getElementById("recentTrips").innerHTML =
    trips.slice(0, 3).map(tripCard).join("") || "<p>No trips yet.</p>";

  let favorites = trips.filter(trip => trip.favorite);
  document.getElementById("favoriteTrips").innerHTML =
    favorites.map(tripCard).join("") || "<p>No favorite trips.</p>";
}


function showStats() {
  let budget = 0;
  let expenses = 0;
  let favorites = 0;

  trips.forEach(trip => {
    budget += Number(trip.budget);
    expenses += totalSpent(trip);
    if (trip.favorite) favorites++;
  });

  document.getElementById("dashboardStats").innerHTML = `
    <div class="stat-card"><div>Total trips</div><div class="stat-number">${trips.length}</div></div>
    <div class="stat-card"><div>Total budget</div><div class="stat-number">${money(budget)}</div></div>
    <div class="stat-card"><div>Expenses</div><div class="stat-number">${money(expenses)}</div></div>
    <div class="stat-card"><div>Favorites</div><div class="stat-number">${favorites}</div></div>`;
}


function fillTripOptions() {
  let options = trips.map(trip =>
    `<option value="${trip.id}">${trip.name}</option>`
  ).join("");

  document.getElementById("itineraryTrip").innerHTML = options;
  document.getElementById("expenseTrip").innerHTML = options;
  document.getElementById("budgetTripSelect").innerHTML = options;
  document.getElementById("itineraryTripFilter").innerHTML =
    `<option value="all">All trips</option>` + options;
}


function showItinerary() {
  let selected = document.getElementById("itineraryTripFilter").value;
  let html = "";

  trips.forEach(trip => {
    if (selected === "all" || selected === trip.id) {
      trip.itinerary.forEach(item => {
        html += `<div class="activity-card">
          <div class="activity-time">${item.date}</div>
          <div class="activity-info"><h3>${item.name}</h3>
          <p>${item.location || ""}</p></div>
          <div class="activity-cost">${money(item.cost)}</div>
        </div>`;
      });
    }
  });

  document.getElementById("itineraryList").innerHTML =
    html || "<p>No activities added yet.</p>";
}


function showBudget() {
  let trip = findTrip(document.getElementById("budgetTripSelect").value);
  let area = document.getElementById("budgetContent");

  if (!trip) {
    area.innerHTML = "<p>Create a trip first.</p>";
    return;
  }

  let spent = totalSpent(trip);
  area.innerHTML = `
    <div class="budget-layout">
      <section class="budget-card">
        <h2>${trip.name}</h2>
        <p>Total budget: <b>${money(trip.budget)}</b></p>
        <p>Spent: <b>${money(spent)}</b></p>
        <p>Remaining: <b>${money(trip.budget - spent)}</b></p>
      </section>
      <section class="expense-card">
        <h2>Expenses</h2>
        ${trip.expenses.map(item =>
          `<p>${item.category}: ${item.description} - ${money(item.amount)}</p>`
        ).join("") || "<p>No expenses yet.</p>"}
      </section>
    </div>`;
}


function updatePage() {
  showTrips();
  showStats();
  fillTripOptions();
  showItinerary();
  showBudget();
}


function openForm(id) {
  document.getElementById(id).showModal();
}

function closeForm(id) {
  document.getElementById(id).close();
}


document.querySelectorAll(".nav-link").forEach(button => {
  button.addEventListener("click", function () {
    document.querySelectorAll(".page-section").forEach(section =>
      section.classList.remove("active")
    );
    document.getElementById(this.dataset.section).classList.add("active");
  });
});


document.addEventListener("click", function (event) {
  let button = event.target.closest("button");
  if (!button) return;

  let action = button.dataset.action;
  let id = button.dataset.id;
  let trip = findTrip(id);

  if (action === "new-trip") openForm("tripDialog");
  if (action === "new-itinerary") openForm("itineraryDialog");
  if (action === "new-expense") openForm("expenseDialog");
  if (action === "logout") {
    sessionStorage.removeItem("wayfarer-signed-in");
    document.body.classList.add("logged-out");
  }

  if (action === "favorite" && trip) {
    trip.favorite = !trip.favorite;
    saveTrips();
    updatePage();
  }

  if (action === "delete" && trip && confirm("Delete this trip?")) {
    trips = trips.filter(item => item.id !== id);
    saveTrips();
    updatePage();
  }

  if (action === "details" && trip) {
    currentTrip = trip;
    document.getElementById("detailsTitle").textContent = trip.name;
    document.getElementById("tripDetails").innerHTML = `
      <p>${trip.destination}</p>
      <p>${trip.startDate} to ${trip.endDate}</p>
      <p>Budget: ${money(trip.budget)}</p>
      <p>Expenses: ${money(totalSpent(trip))}</p>`;
    openForm("detailsDialog");
  }

  if (button.dataset.close) closeForm(button.dataset.close);
});


document.getElementById("tripForm").addEventListener("submit", function (event) {
  event.preventDefault();

  let start = document.getElementById("tripStart").value;
  let end = document.getElementById("tripEnd").value;

  if (end < start) {
    document.getElementById("tripError").textContent = "Return date must be after departure date.";
    return;
  }

  let trip = {
    id: Date.now().toString(),
    name: document.getElementById("tripName").value,
    destination: document.getElementById("tripDestination").value,
    startDate: start,
    endDate: end,
    travelers: Number(document.getElementById("tripTravelers").value),
    budget: Number(document.getElementById("tripBudget").value),
    favorite: false,
    itinerary: [],
    expenses: []
  };

  trips.push(trip);
  saveTrips();
  updatePage();
  closeForm("tripDialog");
  this.reset();
});


document.getElementById("itineraryForm").addEventListener("submit", function (event) {
  event.preventDefault();

  let trip = findTrip(document.getElementById("itineraryTrip").value);
  if (!trip) return;

  trip.itinerary.push({
    name: document.getElementById("activityName").value,
    date: document.getElementById("activityDate").value,
    cost: Number(document.getElementById("activityCost").value),
    location: document.getElementById("activityLocation").value
  });

  saveTrips();
  updatePage();
  closeForm("itineraryDialog");
  this.reset();
});


document.getElementById("expenseForm").addEventListener("submit", function (event) {
  event.preventDefault();

  let trip = findTrip(document.getElementById("expenseTrip").value);
  if (!trip) return;

  trip.expenses.push({
    category: document.getElementById("expenseCategory").value,
    amount: Number(document.getElementById("expenseAmount").value),
    description: document.getElementById("expenseDescription").value
  });

  saveTrips();
  updatePage();
  closeForm("expenseDialog");
  this.reset();
});


if (sessionStorage.getItem("wayfarer-signed-in") === "true") {
  document.body.classList.remove("logged-out");
}

document.getElementById("loginForm").addEventListener("submit", function (event) {
  event.preventDefault();
  sessionStorage.setItem("wayfarer-signed-in", "true");
  document.body.classList.remove("logged-out");
});


document.getElementById("tripSearch").addEventListener("input", showTrips);
document.getElementById("tripFilter").addEventListener("change", showTrips);
document.getElementById("favoriteOnly").addEventListener("change", showTrips);
document.getElementById("itineraryTripFilter").addEventListener("change", showItinerary);
document.getElementById("budgetTripSelect").addEventListener("change", showBudget);


 document.querySelectorAll(".detail-actions").forEach(area => area.style.display = "none");


updatePage();
