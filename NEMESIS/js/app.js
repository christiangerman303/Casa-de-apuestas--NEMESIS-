const STORAGE_KEY = "nemesis_betting_events_json";
const DELETED_EVENTS_KEY = "nemesis_deleted_betting_events_json";

const DEFAULT_EVENTS = [
    { id: 1710000000001, match: "UD Las Palmas - CD Tenerife", sport: "Fútbol", oddHome: "2.10", oddDraw: "3.25", oddAway: "3.40" },
    { id: 1710000000002, match: "CB Gran Canaria - Real Madrid", sport: "Baloncesto", oddHome: "2.45", oddDraw: "-", oddAway: "1.55" },
    { id: 1710000000003, match: "Carlos Alcaraz - Jannik Sinner", sport: "Tenis", oddHome: "1.85", oddDraw: "-", oddAway: "1.95" },
    { id: 1710000000004, match: "G2 Esports - Fnatic", sport: "Esports", oddHome: "1.70", oddDraw: "-", oddAway: "2.15" }
];

const hamburgerButton = document.getElementById("hamburger-button");
const hamburgerIcon = document.getElementById("hamburger-icon");
const mainNavigation = document.getElementById("main-navigation");
const eventForm = document.getElementById("event-form");
const formTitle = document.getElementById("form-title");
const eventIdInput = document.getElementById("event-id");
const eventMatchInput = document.getElementById("event-match");
const eventSportInput = document.getElementById("event-sport");
const oddHomeInput = document.getElementById("odd-home");
const oddDrawInput = document.getElementById("odd-draw");
const oddAwayInput = document.getElementById("odd-away");
const saveEventButton = document.getElementById("save-event-button");
const cancelEditButton = document.getElementById("cancel-edit-button");
const eventsTableBody = document.getElementById("events-table-body");
const restoreEventsButton = document.getElementById("restore-events-button");

let bettingEvents = [];
let deletedEvents = [];

function initializeApp() {
    loadEventsFromJson();
    loadDeletedEventsFromJson();
    renderEventsTable();
    updateRestoreButton();
    registerEventListeners();
}

function loadEventsFromJson() {
    try {
        const savedJson = localStorage.getItem(STORAGE_KEY);
        bettingEvents = savedJson ? JSON.parse(savedJson) : [...DEFAULT_EVENTS];
        if (!savedJson) {
            saveEventsToJson();
        }
    } catch (error) {
        bettingEvents = [...DEFAULT_EVENTS];
        saveEventsToJson();
    }
}

function saveEventsToJson() {
    const jsonString = JSON.stringify(bettingEvents, null, 4);
    localStorage.setItem(STORAGE_KEY, jsonString);
}

function loadDeletedEventsFromJson() {
    try {
        const savedJson = localStorage.getItem(DELETED_EVENTS_KEY);
        deletedEvents = savedJson ? JSON.parse(savedJson) : [];
    } catch (error) {
        deletedEvents = [];
    }
}

function saveDeletedEventsToJson() {
    localStorage.setItem(DELETED_EVENTS_KEY, JSON.stringify(deletedEvents));
}

function updateRestoreButton() {
    restoreEventsButton.disabled = deletedEvents.length === 0;
    restoreEventsButton.textContent = deletedEvents.length > 0
        ? `Recuperar eliminados (${deletedEvents.length})`
        : "Recuperar eliminados";
}

function escapeHtml(value) {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

function renderEventsTable() {
    eventsTableBody.innerHTML = "";

    if (bettingEvents.length === 0) {
        eventsTableBody.innerHTML = '<tr><td colspan="6">No hay eventos disponibles. Añade uno desde el formulario.</td></tr>';
        return;
    }

    bettingEvents.forEach((eventItem) => {
        const tableRow = document.createElement("tr");
        tableRow.innerHTML = `
            <td>${escapeHtml(eventItem.match)}</td>
            <td>${escapeHtml(eventItem.sport)}</td>
            <td><span class="odd-badge">${escapeHtml(eventItem.oddHome)}</span></td>
            <td><span class="odd-badge">${escapeHtml(eventItem.oddDraw)}</span></td>
            <td><span class="odd-badge">${escapeHtml(eventItem.oddAway)}</span></td>
            <td class="action-cells">
                <button type="button" class="edit-button" data-id="${eventItem.id}" aria-label="Editar evento">Editar</button>
                <button type="button" class="delete-button" data-id="${eventItem.id}" aria-label="Eliminar evento">Eliminar</button>
            </td>
        `;
        eventsTableBody.appendChild(tableRow);
    });
}

function handleFormSubmit(event) {
    event.preventDefault();

    const currentId = eventIdInput.value;
    const rawDraw = oddDrawInput.value.trim();
    const homeOdd = parseFloat(oddHomeInput.value);
    const awayOdd = parseFloat(oddAwayInput.value);
    const drawOdd = rawDraw === "" || rawDraw === "-" ? "-" : parseFloat(rawDraw);

    if (!Number.isFinite(homeOdd) || homeOdd < 1.01 || !Number.isFinite(awayOdd) || awayOdd < 1.01) {
        return;
    }

    if (rawDraw !== "" && rawDraw !== "-" && (!Number.isFinite(drawOdd) || drawOdd < 1.01)) {
        return;
    }

    const eventData = {
        id: currentId ? Number(currentId) : Date.now(),
        match: eventMatchInput.value.trim(),
        sport: eventSportInput.value,
        oddHome: homeOdd.toFixed(2),
        oddDraw: rawDraw === "" || rawDraw === "-" ? "-" : drawOdd.toFixed(2),
        oddAway: awayOdd.toFixed(2)
    };

    if (!eventData.match) {
        return;
    }

    bettingEvents = currentId
        ? bettingEvents.map((item) => item.id === eventData.id ? eventData : item)
        : [...bettingEvents, eventData];

    saveEventsToJson();
    renderEventsTable();
    resetForm();
}

function editEvent(eventId) {
    const selectedEvent = bettingEvents.find((item) => item.id === eventId);
    if (!selectedEvent) {
        return;
    }

    eventIdInput.value = selectedEvent.id;
    eventMatchInput.value = selectedEvent.match;
    eventSportInput.value = selectedEvent.sport;
    oddHomeInput.value = selectedEvent.oddHome;
    oddDrawInput.value = selectedEvent.oddDraw === "-" ? "" : selectedEvent.oddDraw;
    oddAwayInput.value = selectedEvent.oddAway;
    formTitle.textContent = "Modificar Evento";
    saveEventButton.textContent = "Actualizar Evento";
    cancelEditButton.classList.remove("hidden");
}

function deleteEvent(eventId) {
    const deletedIndex = bettingEvents.findIndex((item) => item.id === eventId);
    if (deletedIndex === -1) {
        return;
    }

    const [deletedEvent] = bettingEvents.splice(deletedIndex, 1);
    deletedEvents.push({ event: deletedEvent, index: deletedIndex });
    saveDeletedEventsToJson();
    updateRestoreButton();
    saveEventsToJson();
    renderEventsTable();

    if (Number(eventIdInput.value) === eventId) {
        resetForm();
    }
}

function restoreDeletedEvents() {
    if (deletedEvents.length === 0) {
        return;
    }

    const restoredEntries = [...deletedEvents].sort((firstEntry, secondEntry) =>
        firstEntry.index - secondEntry.index
    );
    deletedEvents = [];
    saveDeletedEventsToJson();

    restoredEntries.forEach(({ event, index }) => {
        if (!bettingEvents.some((item) => item.id === event.id)) {
            const restoreIndex = Math.min(index, bettingEvents.length);
            bettingEvents.splice(restoreIndex, 0, event);
        }
    });

    saveEventsToJson();
    renderEventsTable();
    updateRestoreButton();
}

function resetForm() {
    eventForm.reset();
    eventIdInput.value = "";
    formTitle.textContent = "Añadir Nuevo Evento";
    saveEventButton.textContent = "Guardar Evento";
    cancelEditButton.classList.add("hidden");
}

function toggleMobileMenu() {
    const isOpen = mainNavigation.classList.toggle("is-open");
    hamburgerIcon.textContent = isOpen ? "close" : "menu";
    hamburgerButton.setAttribute("aria-expanded", String(isOpen));
}

function registerEventListeners() {
    hamburgerButton.addEventListener("click", toggleMobileMenu);
    eventForm.addEventListener("submit", handleFormSubmit);
    cancelEditButton.addEventListener("click", resetForm);
    restoreEventsButton.addEventListener("click", restoreDeletedEvents);

    eventsTableBody.addEventListener("click", (event) => {
        const clickedElement = event.target.closest("button");
        if (!clickedElement) {
            return;
        }

        const eventId = Number(clickedElement.dataset.id);
        if (clickedElement.classList.contains("edit-button")) {
            editEvent(eventId);
        }
        if (clickedElement.classList.contains("delete-button")) {
            deleteEvent(eventId);
        }
    });
}

document.addEventListener("DOMContentLoaded", initializeApp);


/* =============================================== */
/* EJERCICIO 1 - CAMBIAR LOS COLORES */
/* =============================================== */

/*
document.addEventListener("DOMContentLoaded", () => {

    const cajas = [
        {
            id: "cajaRoja",
            color: "red"
        },
        {
            id: "cajaAzul",
            color: "blue"
        },
        {
            id: "cajaVerde",
            color: "green"
        }
    ];

    cajas.forEach((caja, indice) => {

        const elemento = document.getElementById(caja.id);

        elemento.addEventListener("click", () => {

            if (elemento.style.backgroundColor === caja.color) {

                elemento.style.backgroundColor = "#555";

            } else {

                elemento.style.backgroundColor = caja.color;

            }

            console.log("Se hizo clic en la caja " + (indice + 1));

        });

    });

});
*/

/* =============================================== */
/* EJERCICIO 2 - ARRAY Y GESTION DE PELICULAS */
/* =============================================== */

/*
document.addEventListener("DOMContentLoaded", () => {

    let peliculas = [
        { title: "Jurassic Park", year: 1993 },
        { title: "Titanic", year: 1997 },
        { title: "Gladiator", year: 2000 },
        { title: "Avatar", year: 2009 }
    ];

    const listaPeliculas = document.getElementById("listaPeliculas");

    function mostrarPeliculas() {

        listaPeliculas.innerHTML = "";

        peliculas.forEach((pelicula, indice) => {

            const tarjeta = document.createElement("article");
            tarjeta.classList.add("pelicula-card");

            const titulo = document.createElement("h3");
            titulo.textContent = pelicula.title;

            const anio = document.createElement("p");
            anio.textContent = "(" + pelicula.year + ")";

            const botonEliminar = document.createElement("button");
            botonEliminar.textContent = "Eliminar";

            botonEliminar.addEventListener("click", () => {

                console.log(
                    "Se eliminó " + peliculas[indice].title +
                    " (índice " + indice + ")"
                );

                peliculas.splice(indice, 1);

                mostrarPeliculas();

            });

            const botonInfo = document.createElement("button");
            botonInfo.textContent = "Mostrar Info en Consola";

            botonInfo.addEventListener("click", () => {

                console.log(
                    "La película se llama " +
                    pelicula.title +
                    " y es del año " +
                    pelicula.year
                );

            });

            tarjeta.appendChild(titulo);
            tarjeta.appendChild(anio);
            tarjeta.appendChild(botonEliminar);
            tarjeta.appendChild(botonInfo);

            listaPeliculas.appendChild(tarjeta);

        });

    }

    mostrarPeliculas();

});
*/
