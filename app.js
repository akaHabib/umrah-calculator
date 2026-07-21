(function () {
  "use strict";

  var app = document.getElementById("app");
  var toast = document.getElementById("toast");
  var toastTimer;

  var steps = ["Passengers", "Trip", "Stay", "Hotels", "Transport", "Zyarat"];
  var airports = ["Islamabad (ISB)", "Lahore (LHE)", "Karachi (KHI)", "Jeddah (JED)", "Madinah (MED)"];
  var hotels = {
    makkah: [
      { id: "swissotel", name: "Swissotel Al Maqam", distance: "50 m from Haram" },
      { id: "fairmont", name: "Fairmont Makkah Clock Tower", distance: "100 m from Haram" },
      { id: "pullman-makkah", name: "Pullman ZamZam", distance: "150 m from Haram" },
      { id: "hilton", name: "Hilton Suites Makkah", distance: "250 m from Haram" },
      { id: "anjum", name: "Anjum Hotel", distance: "400 m from Haram" }
    ],
    madinah: [
      { id: "dar-al-taqwa", name: "Dar Al Taqwa", distance: "30 m from Masjid al Nabawi" },
      { id: "pullman-madinah", name: "Pullman ZamZam Madina", distance: "80 m from Masjid al Nabawi" },
      { id: "anwar", name: "Anwar Al Madinah Movenpick", distance: "120 m from Masjid al Nabawi" },
      { id: "oberoi", name: "Oberoi Madina", distance: "200 m from Masjid al Nabawi" },
      { id: "millennium", name: "Millennium Madinah", distance: "350 m from Masjid al Nabawi" }
    ]
  };

  var state = {
    current: 1,
    maxVisited: 1,
    passengers: { adults: 1, children: 0, infants: 0 },
    contact: { name: "", phone: "", email: "" },
    trip: {
      onwardFrom: "", onwardTo: "", onwardDate: "",
      returnFrom: "", returnTo: "", returnDate: ""
    },
    stays: [
      { city: "Makkah", checkin: "", checkout: "", nights: "", roomConfigs: [{ type: "", quantity: 1 }] },
      { city: "Madinah", checkin: "", checkout: "", nights: "", roomConfigs: [{ type: "", quantity: 1 }] }
    ],
    hotelSelections: { makkah: [], madinah: [] },
    vehicle: "sedan",
    airportTransportMode: "bus",
    airportVehicle: "sedan",
    segments: ["bus", "bus"],
    zyaratMode: "bus",
    zyaratLocations: [],
    selectedQuote: null,
    booked: false,
    reference: ""
  };

  function applyPresentationState() {
    var screen = new URLSearchParams(window.location.search).get("screen");
    if (!screen) return;

    state.maxVisited = 6;
    state.passengers = { adults: 2, children: 1, infants: 0 };
    state.contact = { name: "Ahsan Khan", phone: "+92 300 1234567", email: "ahsan@example.com" };
    state.trip = {
      onwardFrom: "Islamabad (ISB)", onwardTo: "Jeddah (JED)", onwardDate: "2026-10-12",
      returnFrom: "Madinah (MED)", returnTo: "Islamabad (ISB)", returnDate: "2026-10-25"
    };
    state.stays = [
      { city: "Makkah", checkin: "2026-10-12", checkout: "2026-10-19", nights: 7, roomConfigs: [{ type: "Double", quantity: 1 }, { type: "Single", quantity: 1 }] },
      { city: "Madinah", checkin: "2026-10-19", checkout: "2026-10-25", nights: 6, roomConfigs: [{ type: "Triple", quantity: 1 }] }
    ];
    state.hotelSelections = { makkah: ["swissotel", "fairmont"], madinah: ["dar-al-taqwa", "pullman-madinah"] };
    state.vehicle = "h1";
    state.airportTransportMode = screen === "transport-private" ? "private" : "bus";
    state.airportVehicle = "h1";
    state.segments = ["private", "private"];
    state.zyaratMode = "private";
    state.zyaratLocations = ["Makkah Zyarat", "Madinah Zyarat"];

    var screenMap = { passengers: 1, trip: 2, stay: 3, hotels: 4, transport: 5, "transport-private": 5, zyarat: 6, quotes: 7, confirmation: 8 };
    state.current = screenMap[screen] || 1;
    if (state.current === 8) state.selectedQuote = 1;
    document.body.classList.add("presentation-mode");
  }

  applyPresentationState();

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#039;");
  }

  function getPath(path) {
    return path.split(".").reduce(function (obj, key) { return obj == null ? "" : obj[key]; }, state);
  }

  function setPath(path, value) {
    var parts = path.split(".");
    var cursor = state;
    parts.slice(0, -1).forEach(function (key) { cursor = cursor[key]; });
    cursor[parts[parts.length - 1]] = value;
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove("is-visible"); }, 3200);
  }

  function field(path, label, type, options) {
    options = options || {};
    var value = getPath(path);
    var cls = "field " + (options.className || "");
    var attributes = [
      "class=\"control\"",
      "data-path=\"" + esc(path) + "\"",
      "id=\"" + esc(path.replace(/\./g, "-")) + "\"",
      options.required ? "required" : "",
      options.min != null ? "min=\"" + options.min + "\"" : "",
      options.readonly ? "readonly" : ""
    ].filter(Boolean).join(" ");
    var input;
    if (type === "select") {
      var choices = (options.choices || []).map(function (item) {
        var itemValue = typeof item === "string" ? item : item.value;
        var itemLabel = typeof item === "string" ? item : item.label;
        return "<option value=\"" + esc(itemValue) + "\"" + (String(value) === String(itemValue) ? " selected" : "") + ">" + esc(itemLabel) + "</option>";
      }).join("");
      input = "<select " + attributes + "><option value=\"\">" + esc(options.placeholder || "Select") + "</option>" + choices + "</select>";
    } else {
      input = "<input " + attributes + " type=\"" + esc(type) + "\" value=\"" + esc(value) + "\" placeholder=\"" + esc(options.placeholder || "") + "\">";
    }
    return "<div class=\"" + cls.trim() + "\"><label for=\"" + esc(path.replace(/\./g, "-")) + "\">" + esc(label) + "</label>" + input +
      (options.hint ? "<span class=\"field-hint\">" + esc(options.hint) + "</span>" : "") + "</div>";
  }

  function pageHead(title, copy, eyebrow, extra) {
    return "<div class=\"page-head\"><div><p class=\"eyebrow\">" + esc(eyebrow || "Build your custom package") + "</p><h1>" +
      esc(title) + "</h1><p class=\"page-intro\">" + esc(copy) + "</p></div>" +
      (extra || "<div class=\"trust-chip\">Private & secure</div>") + "</div>";
  }

  function progress() {
    var progressValue = Math.round((state.current / 6) * 100);
    var items = steps.map(function (label, index) {
      var number = index + 1;
      var classes = ["step"];
      if (number < state.current) classes.push("is-complete");
      if (number === state.current) classes.push("is-active");
      if (number <= state.maxVisited) classes.push("is-available");
      return "<button type=\"button\" class=\"" + classes.join(" ") + "\" data-action=\"go-step\" data-step=\"" + number + "\"" +
        (number > state.maxVisited ? " disabled" : "") + "><span class=\"step-number\">" + (number < state.current ? "✓" : number) +
        "</span><span class=\"step-label\">" + esc(label) + "</span></button>";
    }).join("");
    return "<section class=\"progress-card\" aria-label=\"Quotation progress\"><div class=\"progress-meta\"><span><strong>Step " +
      state.current + " of 6</strong> · " + esc(steps[state.current - 1]) + "</span><span>" + progressValue +
      "% complete</span></div><div class=\"stepper\">" + items + "</div></section>";
  }

  function panel(title, copy, content, index, extraClass) {
    return "<section class=\"panel " + (extraClass || "") + "\"><div class=\"panel-inner\"><div class=\"panel-head\"><div class=\"panel-heading-wrap\">" +
      (index ? "<span class=\"section-index\">" + esc(index) + "</span>" : "") + "<div><h2 class=\"panel-title\">" + title +
      "</h2>" + (copy ? "<p class=\"panel-copy\">" + copy + "</p>" : "") + "</div></div></div>" + content + "</div></section>";
  }

  function actions(nextLabel) {
    return "<div class=\"action-bar\">" +
      (state.current > 1 ? "<button type=\"button\" class=\"btn btn-secondary\" data-action=\"back\">← Back</button>" : "<span></span>") +
      "<button type=\"button\" class=\"btn btn-primary btn-wide\" data-action=\"next\">" + esc(nextLabel || "Continue") + " →</button></div>";
  }

  function renderStepOne() {
    var passengers = "<div class=\"field-grid\">" +
      field("passengers.adults", "Adults", "number", { min: 1, required: true, hint: "12 years and above" }) +
      field("passengers.children", "Children", "number", { min: 0, hint: "2–12 years" }) +
      field("passengers.infants", "Infants", "number", { min: 0, hint: "0–2 years" }) + "</div>";
    var contact = "<div class=\"field-grid\">" +
      field("contact.name", "Full name", "text", { placeholder: "John Doe" }) +
      field("contact.phone", "Phone number", "tel", { placeholder: "+92 300 0000000" }) +
      field("contact.email", "Email address", "email", { placeholder: "you@email.com" }) + "</div>";
    return pageHead("Let’s plan your Umrah journey", "Start with the people travelling. You can add contact details now or complete them before booking.", "Umrah package calculator") +
      progress() + "<div class=\"content-stack\">" +
      panel("Passenger details", "Total number of travellers", passengers, "01") +
      panel("Passenger’s contact details <span class=\"optional\">(Optional)</span>", "Primary passenger contact information", contact, "02") +
      "</div>" + actions("Trip details");
  }

  function renderStepTwo() {
    var airportChoices = airports;
    var onward = "<div class=\"field-grid\">" +
      field("trip.onwardFrom", "Departure from", "select", { choices: airportChoices, placeholder: "Select airport", required: true }) +
      field("trip.onwardTo", "Arrival to", "select", { choices: airportChoices, placeholder: "Select airport", required: true }) +
      field("trip.onwardDate", "Departure date", "date", { required: true }) + "</div>";
    var returning = "<div class=\"field-grid\">" +
      field("trip.returnFrom", "Departure from", "select", { choices: airportChoices, placeholder: "Select airport", required: true }) +
      field("trip.returnTo", "Arrival to", "select", { choices: airportChoices, placeholder: "Select airport", required: true }) +
      field("trip.returnDate", "Departure date", "date", { required: true }) + "</div>";
    return pageHead("Tell us about your flights", "Add the onward and return journey details so transfers and stays align with your travel plan.", "Umrah package calculator") +
      progress() + "<div class=\"content-stack\">" +
      panel("Onward trip", "Onward flight information", onward, "01") +
      panel("Return trip", "Return flight information", returning, "02") + "</div>" + actions("Plan your stay");
  }

  function slotRoomCount(stay) {
    return stay && stay.roomConfigs ? stay.roomConfigs.length : 0;
  }

  function totalRooms(stay) {
    return (stay.roomConfigs || []).reduce(function (total, config) { return total + Number(config.quantity || 0); }, 0);
  }

  function roomSummary(stay) {
    return (stay.roomConfigs || []).map(function (config) {
      var quantity = Number(config.quantity || 0);
      return quantity + " " + config.type + (quantity === 1 ? " room" : " rooms");
    }).join(", ");
  }

  function roomConfiguration(stayIndex, config, configIndex) {
    var prefix = "stays." + stayIndex + ".roomConfigs." + configIndex;
    return "<div class=\"room-config-row\"><span class=\"room-config-number\">" + (configIndex + 1) + "</span>" +
      field(prefix + ".type", "Room type", "select", { choices: ["Single", "Double", "Triple", "Quad"], placeholder: "Select room type", required: true }) +
      field(prefix + ".quantity", "Number of rooms", "number", { min: 1, required: true }) +
      (slotRoomCount(state.stays[stayIndex]) > 1 ? "<button type=\"button\" class=\"icon-btn room-delete\" data-action=\"delete-room-config\" data-stay-index=\"" + stayIndex + "\" data-config-index=\"" + configIndex + "\" aria-label=\"Delete room configuration " + (configIndex + 1) + "\">×</button>" : "<span class=\"room-delete-placeholder\"></span>") + "</div>";
  }

  function staySlot(slot, index) {
    var prefix = "stays." + index;
    var heading = "<div class=\"panel-head\"><div class=\"panel-heading-wrap\"><span class=\"section-index\">" + String(index + 1).padStart(2, "0") + "</span><div><h2 class=\"panel-title\">Stay slot " + (index + 1) + "</h2><p class=\"panel-copy\">Hotel city, duration & room configuration</p></div></div>" +
      (state.stays.length > 1 ? "<button type=\"button\" class=\"btn btn-danger-soft btn-small\" data-action=\"delete-stay\" data-index=\"" + index + "\">Delete stay</button>" : "") + "</div>";
    var stayDetails = "<div class=\"field-grid stay-details\">" +
      field(prefix + ".city", "City", "select", { choices: ["Makkah", "Madinah"], placeholder: "Select city", required: true, className: "fifth" }) +
      field(prefix + ".checkin", "Check in", "date", { required: true, className: "fifth wide" }) +
      field(prefix + ".checkout", "Check out", "date", { required: true, className: "fifth wide" }) +
      field(prefix + ".nights", "Total nights", "number", { readonly: true, className: "fifth" }) + "</div>";
    var rooms = "<div class=\"room-config-section\"><div class=\"room-config-head\"><div><h3>Room configurations</h3><p>Every configuration requires a room type and quantity.</p></div><button type=\"button\" class=\"btn btn-secondary btn-small\" data-action=\"add-room-config\" data-index=\"" + index + "\">＋ Add room type</button></div><div class=\"room-config-list\">" +
      slot.roomConfigs.map(function (config, configIndex) { return roomConfiguration(index, config, configIndex); }).join("") + "</div></div>";
    return "<section class=\"panel\"><div class=\"panel-inner\">" + heading + stayDetails + rooms + "</div></section>";
  }

  function renderStepThree() {
    var slots = state.stays.map(staySlot).join("");
    var add = "<button type=\"button\" class=\"add-slot\" data-action=\"add-stay\">＋ Add another stay slot</button>";
    return pageHead("Shape your stay", "Add as many stay slots as your itinerary needs, then define every required room type and quantity.", "Umrah package calculator") +
      progress() + "<div class=\"content-stack\">" + slots + add + "</div>" + actions("Choose hotels");
  }

  function hotelCard(city, hotel) {
    var selected = state.hotelSelections[city].indexOf(hotel.id) !== -1;
    return "<label class=\"check-card" + (selected ? " is-selected" : "") + "\"><input type=\"checkbox\" data-action=\"toggle-hotel\" data-city=\"" +
      city + "\" value=\"" + hotel.id + "\"" + (selected ? " checked" : "") + "><span><strong>" + esc(hotel.name) +
      "</strong><small>" + esc(hotel.distance) + "</small></span></label>";
  }

  function hotelPanel(city, title, index) {
    var count = state.hotelSelections[city].length;
    var body = "<div class=\"panel-head\" style=\"margin-bottom:16px\"><div><h2 class=\"panel-title\">" + title +
      "</h2><p class=\"panel-copy\">Choose up to two properties</p></div><span class=\"selection-count\">" + count +
      "/2 selected</span></div><div class=\"option-grid\">" + hotels[city].map(function (hotel) { return hotelCard(city, hotel); }).join("") + "</div>";
    return "<section class=\"panel hotel-group\"><div class=\"panel-inner\">" + body + "</div></section>";
  }

  function renderStepFour() {
    return pageHead("Choose your hotels", "Select a maximum of two hotels in each city. Multiple selections generate quotation combinations for easy comparison.", "Umrah package calculator") +
      progress() + "<div class=\"notice\"><span class=\"notice-icon\">i</span><span>Select up to <strong>2 hotels</strong> from each city. If you select two from both cities, four quotation combinations will be generated.</span></div>" +
      hotelPanel("makkah", "Makkah hotels", "01") + hotelPanel("madinah", "Madinah hotels", "02") + actions("Transport options");
  }

  function vehicleCard(id, name, capacity, image, selectionKey, actionName, groupName) {
    var selected = state[selectionKey] === id;
    return "<label class=\"vehicle-card" + (selected ? " is-selected" : "") + "\"><div class=\"vehicle-image\"><img src=\"assets/" +
      image + "\" alt=\"" + esc(name) + " vehicle\"></div><div class=\"vehicle-info\"><span><strong>" + esc(name) +
      "</strong><small>Up to " + capacity + " pax</small></span><input type=\"radio\" name=\"" + groupName + "\" value=\"" + id +
      "\" data-action=\"" + actionName + "\"" + (selected ? " checked" : "") + "></div></label>";
  }

  function vehicleOptions(selectionKey, actionName, groupName) {
    return "<div class=\"vehicle-grid\">" +
      vehicleCard("sedan", "Sedan", 3, "sedan.png", selectionKey, actionName, groupName) +
      vehicleCard("h1", "H1", 6, "h1.png", selectionKey, actionName, groupName) +
      vehicleCard("gmc", "GMC", 6, "gmc.png", selectionKey, actionName, groupName) + "</div>";
  }

  function segment(index) {
    var selected = state.segments[index];
    return "<div class=\"segment\"><div class=\"segment-head\"><strong>Makkah → Madinah</strong><small>Intercity transport mode</small></div>" +
      "<div class=\"segmented\"><button type=\"button\" class=\"segment-option" + (selected === "bus" ? " is-selected" : "") +
      "\" data-action=\"segment\" data-index=\"" + index + "\" data-value=\"bus\">Bus</button><button type=\"button\" class=\"segment-option" +
      (selected === "private" ? " is-selected" : "") + "\" data-action=\"segment\" data-index=\"" + index +
      "\" data-value=\"private\">Private</button></div></div>";
  }

  function renderStepFive() {
    var passengerCount = Number(state.passengers.adults) + Number(state.passengers.children) + Number(state.passengers.infants);
    var airportModes = "<div class=\"segmented\"><button type=\"button\" class=\"segment-option" + (state.airportTransportMode === "bus" ? " is-selected" : "") +
      "\" data-action=\"airport-mode\" data-value=\"bus\">Bus</button><button type=\"button\" class=\"segment-option" +
      (state.airportTransportMode === "private" ? " is-selected" : "") + "\" data-action=\"airport-mode\" data-value=\"private\">Private transport</button></div>";
    if (state.airportTransportMode === "private") {
      airportModes += "<div class=\"airport-private-selector\"><h3>Select an airport transfer vehicle</h3><p>The same trusted vehicle options are available for your private airport transfer.</p>" + vehicleOptions("airportVehicle", "select-airport-vehicle", "airport-vehicle") + "</div>";
    }
    return pageHead("Arrange your transport", "Choose your preferred vehicles, airport transfer mode and intercity transport.", "Umrah package calculator") +
      progress() + "<div class=\"notice\"><span class=\"notice-icon\">i</span><span>Airport transport is configured separately from your intercity travel.</span></div><div class=\"content-stack\">" +
      panel("Transportation mode", "Recommended based on " + passengerCount + " passenger" + (passengerCount === 1 ? "" : "s"), vehicleOptions("vehicle", "select-vehicle", "vehicle"), "01") +
      panel("Airport transport", "Choose bus or a private airport transfer", airportModes, "02") +
      panel("Intercity transport", "Choose a mode for each travel segment", "<div class=\"segment-list\">" + segment(0) + segment(1) + "</div>", "03") +
      "</div>" + actions("Plan Zyarat");
  }

  function renderStepSix() {
    var modes = "<div class=\"segmented\"><button type=\"button\" class=\"segment-option" + (state.zyaratMode === "bus" ? " is-selected" : "") +
      "\" data-action=\"zyarat-mode\" data-value=\"bus\">Bus</button><button type=\"button\" class=\"segment-option" +
      (state.zyaratMode === "private" ? " is-selected" : "") + "\" data-action=\"zyarat-mode\" data-value=\"private\">Private</button></div>";
    var locationNames = ["Makkah", "Madinah", "Taif", "Badr"];
    var locations = "<div class=\"location-grid\">" + locationNames.map(function (name) {
      var selected = state.zyaratLocations.indexOf(name) !== -1;
      return "<label class=\"location-card" + (selected ? " is-selected" : "") + "\"><input type=\"checkbox\" data-action=\"toggle-location\" value=\"" +
        name + "\"" + (selected ? " checked" : "") + "><span>" + name + "</span></label>";
    }).join("") + "</div>";
    return pageHead("Personalise your Zyarat", "Choose your preferred transport mode and the sacred places you would like to visit.", "Umrah package calculator") +
      progress() + "<div class=\"notice\"><span class=\"notice-icon\">i</span><span>Airport transfers will remain private, regardless of the Zyarat mode selected.</span></div><div class=\"content-stack\">" +
      panel("Zyarat transport", "Select preferred mode", modes, "01") +
      panel("Zyarat locations", "Choose sites to visit", locations, "02") + "</div>" + actions("Get quotations");
  }

  function findHotel(city, id) {
    return hotels[city].filter(function (item) { return item.id === id; })[0];
  }

  function quoteCombinations() {
    var makkah = state.hotelSelections.makkah.map(function (id) { return findHotel("makkah", id); });
    var madinah = state.hotelSelections.madinah.map(function (id) { return findHotel("madinah", id); });
    var combos = [];
    makkah.forEach(function (m) { madinah.forEach(function (d) { combos.push({ makkah: m, madinah: d }); }); });
    return combos;
  }

  function passengerVisaCount() {
    return Math.max(1, Number(state.passengers.adults || 0) + Number(state.passengers.children || 0));
  }

  function prices() {
    var visaCount = passengerVisaCount();
    var airport = 53200;
    var intercity = 12160;
    var subtotal = airport + intercity;
    var visa = 25000 * visaCount;
    var service = 5000;
    return { airport: airport, intercity: intercity, subtotal: subtotal, visa: visa, service: service, total: subtotal + visa + service };
  }

  function money(value) {
    return "PKR " + Number(value).toLocaleString("en-PK");
  }

  function miniHotel(city, hotel) {
    var stay = state.stays.filter(function (item) { return item.city === city; })[0] || state.stays[0];
    return "<div class=\"hotel-mini\"><span>" + city + " — " + esc(hotel.distance) + "</span><strong>" + esc(hotel.name) +
      "</strong><small>" + esc(stay.nights || 0) + " nights · " + esc(roomSummary(stay)) + "</small></div>";
  }

  function priceList() {
    var p = prices();
    return "<dl class=\"price-list\">" +
      "<div class=\"price-row\"><dt>Makkah hotel</dt><dd>PKR 0</dd></div>" +
      "<div class=\"price-row\"><dt>Madinah hotel</dt><dd>PKR 0</dd></div>" +
      "<div class=\"price-row\"><dt>Airport transfers</dt><dd>" + money(p.airport) + "</dd></div>" +
      "<div class=\"price-row\"><dt>Intercity transport</dt><dd>" + money(p.intercity) + "</dd></div>" +
      "<div class=\"price-row\"><dt>Zyarat</dt><dd>PKR 0</dd></div>" +
      "<div class=\"price-row subtotal\"><dt>Subtotal</dt><dd>" + money(p.subtotal) + "</dd></div>" +
      "<div class=\"price-row\"><dt>VISA processing fee (" + passengerVisaCount() + " pax)</dt><dd>" + money(p.visa) + "</dd></div>" +
      "<div class=\"price-row\"><dt>Service charges</dt><dd>" + money(p.service) + "</dd></div>" +
      "<div class=\"price-row total\"><dt>Grand total</dt><dd>" + money(p.total) + "</dd></div></dl>";
  }

  function quoteCard(combo, index, compact) {
    var p = prices();
    var selected = state.selectedQuote === index;
    return "<article class=\"quote-card" + (selected ? " is-selected" : "") + "\"><div class=\"quote-top\"><div><p class=\"quote-kicker\">Quotation # " +
      (index + 1) + "</p><h2 class=\"quote-title\">" + esc(combo.makkah.name) + " + " + esc(combo.madinah.name) +
      "</h2></div><div class=\"quote-price\"><small>Total</small><strong>" + money(p.total) + "</strong></div></div><div class=\"quote-body\"><div class=\"hotel-pair\">" +
      miniHotel("Makkah", combo.makkah) + miniHotel("Madinah", combo.madinah) + "</div>" + priceList() +
      (compact ? "" : "<button type=\"button\" class=\"btn btn-primary quote-select\" data-action=\"select-quote\" data-index=\"" +
        index + "\">Select this quotation</button>") + "</div></article>";
  }

  function renderQuotes() {
    var combos = quoteCombinations();
    var cards = combos.length ? combos.map(function (combo, index) { return quoteCard(combo, index, false); }).join("") :
      "<div class=\"empty-state\">No hotel combinations are available yet. Go back and choose at least one hotel in each city.</div>";
    return pageHead("Your tailored quotations", "Compare every hotel combination generated from your choices. All prices are shown in PKR and include visa processing and service charges.", "Quotations of your custom Umrah package",
      "<div class=\"rate-chip\">1 SAR = 76 PKR</div>") +
      "<div class=\"notice\"><span class=\"notice-icon\">i</span><span>Below are " + combos.length +
      " quotation" + (combos.length === 1 ? "" : "s") + " generated from your selected hotel combinations.</span></div>" +
      "<div class=\"quote-layout\">" + cards + "</div><div class=\"action-bar\"><button type=\"button\" class=\"btn btn-secondary\" data-action=\"back\">← Back</button><button type=\"button\" class=\"btn btn-ghost\" disabled>Select a quotation above to continue</button></div>";
  }

  function renderConfirmation() {
    var combos = quoteCombinations();
    var combo = combos[state.selectedQuote == null ? 0 : state.selectedQuote];
    if (!combo) { state.current = 7; return renderQuotes(); }
    var form = "<form id=\"booking-form\" novalidate><div class=\"field-grid\">" +
      field("contact.name", "Full name", "text", { placeholder: "John Doe", required: true, className: "full" }) +
      field("contact.phone", "Phone number", "tel", { placeholder: "+92 300 0000000", required: true, className: "full" }) +
      field("contact.email", "Email address", "email", { placeholder: "you@email.com", required: true, className: "full" }) +
      "</div><button type=\"submit\" class=\"btn btn-primary quote-select\">Book quotation</button></form>";
    return pageHead("Confirm your quotation", "Review the selected package and add the primary passenger’s details to complete your booking request.", "Quotation of your custom Umrah package") +
      "<div class=\"confirmation-grid\">" +
      panel("Passenger’s contact details", "Please fill the section below to confirm your quotation.", form, "01") +
      "<div class=\"summary-card\">" + quoteCard(combo, state.selectedQuote || 0, true) + "</div></div>" +
      "<div class=\"action-bar\"><button type=\"button\" class=\"btn btn-secondary\" data-action=\"back\">← Back</button><span></span></div>";
  }

  function renderSuccess() {
    return "<section class=\"booking-success\"><div class=\"success-mark\">✓</div><p class=\"eyebrow\" style=\"justify-content:center\">Quotation booked</p>" +
      "<h2>Your Umrah journey is in good hands</h2><p>We’ve received your quotation request. An Umrah specialist will contact you using the details provided.</p>" +
      "<div class=\"reference-box\">" + esc(state.reference) + "</div><br><button type=\"button\" class=\"btn btn-secondary\" data-action=\"start-over\">Create another quotation</button></section>";
  }

  function calculateNights(index) {
    var stay = state.stays[index];
    if (!stay || !stay.checkin || !stay.checkout) return;
    var start = new Date(stay.checkin + "T00:00:00");
    var end = new Date(stay.checkout + "T00:00:00");
    var days = Math.round((end - start) / 86400000);
    stay.nights = days > 0 ? days : "";
  }

  function validateCurrent() {
    if (state.current === 1) {
      if (Number(state.passengers.adults) < 1) return "Please add at least one adult traveller.";
    }
    if (state.current === 2) {
      var tripValues = Object.keys(state.trip).map(function (key) { return state.trip[key]; });
      if (tripValues.some(function (value) { return !value; })) return "Please complete all onward and return trip details.";
      if (state.trip.onwardFrom === state.trip.onwardTo || state.trip.returnFrom === state.trip.returnTo) return "Departure and arrival airports must be different.";
      if (state.trip.returnDate < state.trip.onwardDate) return "The return date must be after the onward date.";
    }
    if (state.current === 3) {
      if (!state.stays.length) return "Please add at least one stay slot.";
      var invalidStay = state.stays.some(function (stay) {
        var invalidRoom = !stay.roomConfigs.length || stay.roomConfigs.some(function (config) { return !config.type || Number(config.quantity) < 1; });
        return !stay.city || !stay.checkin || !stay.checkout || !stay.nights || invalidRoom;
      });
      if (invalidStay) return "Please complete the city, dates, room type and quantity for every stay slot.";
    }
    if (state.current === 4) {
      if (!state.hotelSelections.makkah.length || !state.hotelSelections.madinah.length) return "Select at least one hotel in both Makkah and Madinah.";
    }
    if (state.current === 5) {
      if (!state.vehicle) return "Please choose a transportation mode.";
      if (!state.airportTransportMode) return "Please choose an airport transport mode.";
      if (state.airportTransportMode === "private" && !state.airportVehicle) return "Please choose a private airport transfer vehicle.";
    }
    if (state.current === 6 && !state.zyaratLocations.length) return "Choose at least one Zyarat location.";
    return "";
  }

  function goNext() {
    var error = validateCurrent();
    if (error) { showToast(error); return; }
    if (state.current < 6) {
      state.current += 1;
      state.maxVisited = Math.max(state.maxVisited, state.current);
    } else {
      state.current = 7;
    }
    render(true);
  }

  function goBack() {
    if (state.current === 8) state.current = 7;
    else if (state.current === 7) state.current = 6;
    else state.current = Math.max(1, state.current - 1);
    render(true);
  }

  function handleClick(event) {
    var target = event.target.closest("[data-action]");
    if (!target) return;
    var action = target.dataset.action;
    if (action === "next") goNext();
    if (action === "back") goBack();
    if (action === "go-step") {
      var step = Number(target.dataset.step);
      if (step <= state.maxVisited) { state.current = step; render(true); }
    }
    if (action === "add-stay") {
      state.stays.push({ city: "", checkin: "", checkout: "", nights: "", roomConfigs: [{ type: "", quantity: 1 }] });
      render();
    }
    if (action === "delete-stay" && state.stays.length > 1) {
      state.stays.splice(Number(target.dataset.index), 1);
      render();
    }
    if (action === "add-room-config") {
      state.stays[Number(target.dataset.index)].roomConfigs.push({ type: "", quantity: 1 });
      render();
    }
    if (action === "delete-room-config") {
      var stayIndex = Number(target.dataset.stayIndex);
      var configIndex = Number(target.dataset.configIndex);
      if (state.stays[stayIndex].roomConfigs.length > 1) state.stays[stayIndex].roomConfigs.splice(configIndex, 1);
      render();
    }
    if (action === "segment") {
      state.segments[Number(target.dataset.index)] = target.dataset.value;
      render();
    }
    if (action === "zyarat-mode") {
      state.zyaratMode = target.dataset.value;
      render();
    }
    if (action === "airport-mode") {
      state.airportTransportMode = target.dataset.value;
      render();
    }
    if (action === "select-quote") {
      state.selectedQuote = Number(target.dataset.index);
      state.current = 8;
      render(true);
    }
    if (action === "start-over") {
      window.location.reload();
    }
  }

  function handleChange(event) {
    var target = event.target;
    if (target.dataset.path) {
      var value = target.type === "number" ? Number(target.value) : target.value;
      setPath(target.dataset.path, value);
      var stayMatch = target.dataset.path.match(/^stays\.(\d+)\.(checkin|checkout)$/);
      if (stayMatch) calculateNights(Number(stayMatch[1]));
      render();
      return;
    }
    if (target.dataset.action === "toggle-hotel") {
      var city = target.dataset.city;
      var selected = state.hotelSelections[city];
      if (target.checked && selected.length >= 2) {
        target.checked = false;
        showToast("You can select a maximum of two hotels in each city.");
        return;
      }
      if (target.checked) selected.push(target.value);
      else state.hotelSelections[city] = selected.filter(function (id) { return id !== target.value; });
      state.selectedQuote = null;
      render();
    }
    if (target.dataset.action === "select-vehicle") {
      state.vehicle = target.value;
      render();
    }
    if (target.dataset.action === "select-airport-vehicle") {
      state.airportVehicle = target.value;
      render();
    }
    if (target.dataset.action === "toggle-location") {
      if (target.checked) state.zyaratLocations.push(target.value);
      else state.zyaratLocations = state.zyaratLocations.filter(function (name) { return name !== target.value; });
      render();
    }
  }

  function handleInput(event) {
    var target = event.target;
    if (!target.dataset.path || target.type === "number" || target.type === "date" || target.type === "time") return;
    setPath(target.dataset.path, target.value);
  }

  function handleSubmit(event) {
    if (event.target.id !== "booking-form") return;
    event.preventDefault();
    var form = event.target;
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(state.contact.email)) {
      showToast("Please enter a valid email address.");
      return;
    }
    state.reference = "UMR-" + new Date().getFullYear() + "-" + String(Date.now()).slice(-6);
    state.booked = true;
    render(true);
  }

  function render(scroll) {
    var html;
    if (state.booked) html = renderSuccess();
    else if (state.current === 1) html = renderStepOne();
    else if (state.current === 2) html = renderStepTwo();
    else if (state.current === 3) html = renderStepThree();
    else if (state.current === 4) html = renderStepFour();
    else if (state.current === 5) html = renderStepFive();
    else if (state.current === 6) html = renderStepSix();
    else if (state.current === 7) html = renderQuotes();
    else html = renderConfirmation();
    app.innerHTML = html;
    if (scroll) window.scrollTo({ top: 0, behavior: "smooth" });
  }

  app.addEventListener("click", handleClick);
  app.addEventListener("change", handleChange);
  app.addEventListener("input", handleInput);
  app.addEventListener("submit", handleSubmit);
  render();
})();
