const menyFlikar = document.querySelectorAll(".box[data-sida]");
const sidor = document.querySelectorAll(".sida");

function visaSida(sidaId) {
    sidor.forEach(function (sida) {
        sida.hidden = sida.id !== sidaId;
    });

    menyFlikar.forEach(function (flik) {
        const aktiv = flik.dataset.sida === sidaId;
        flik.classList.toggle("active", aktiv);
        flik.setAttribute("aria-current", aktiv ? "page" : "false");
    });

    localStorage.setItem("senastVisadSida", sidaId);
    history.replaceState(null, "", "#" + sidaId);
}

menyFlikar.forEach(function (flik) {
    flik.addEventListener("click", function () {
        visaSida(flik.dataset.sida);
    });
});

const tillgangligaSidor = ["kalender", "foderstat", "form"];
const sparadSida = localStorage.getItem("senastVisadSida");
const startSida = window.location.hash.slice(1);
const giltigSparadSida = tillgangligaSidor.includes(sparadSida);
const giltigStartSida = tillgangligaSidor.includes(startSida);
visaSida(giltigStartSida ? startSida : giltigSparadSida ? sparadSida : "kalender");

(function () {
    const kalenderElement = document.getElementById("calendar-month-year");
    const dagarBehallare = document.getElementById("calendar-days");
    const prevKnapp = document.getElementById("prev-month");
    const nextKnapp = document.getElementById("next-month");
    const modal = document.getElementById("activity-modal");
    const modalTitle = document.getElementById("modal-title");
    const closeModal = document.getElementById("close-activity-modal");
    const saveActivity = document.getElementById("save-activity");
    const deleteActivity = document.getElementById("delete-activity");
    const dateInput = document.getElementById("act-date");
    const textInput = document.getElementById("act-text");

    if (!kalenderElement || !dagarBehallare) return;

    const today = new Date();
    let shownYear = today.getFullYear();
    let shownMonth = today.getMonth();
    let activities = [];
    let editingIndex = -1;

    try {
        const saved = JSON.parse(localStorage.getItem("kalender_aktiviteter"));
        if (Array.isArray(saved)) activities = saved;
    } catch (error) {
        localStorage.removeItem("kalender_aktiviteter");
    }

    function renderCalendar(year, month) {
        const monthDate = new Date(year, month, 1);
        const monthName = monthDate.toLocaleDateString("sv-SE", {
            month: "long",
            year: "numeric"
        });
        kalenderElement.textContent =
            monthName.charAt(0).toUpperCase() + monthName.slice(1);

        let startWeekday = monthDate.getDay() - 1;
        if (startWeekday === -1) startWeekday = 6;

        dagarBehallare.replaceChildren();

        for (let i = 0; i < startWeekday; i++) {
            const empty = document.createElement("div");
            empty.className = "empty";
            dagarBehallare.appendChild(empty);
        }

        const daysInMonth = new Date(year, month + 1, 0).getDate();

        for (let day = 1; day <= daysInMonth; day++) {
            const dayBox = document.createElement("div");
            const dateString =
                `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

            if (
                year === today.getFullYear() &&
                month === today.getMonth() &&
                day === today.getDate()
            ) {
                dayBox.classList.add("today");
            }

            const number = document.createElement("span");
            number.className = "ac-day-number";
            number.textContent = day;
            dayBox.appendChild(number);

            const activity = activities.find(function (item) {
                return item.datum === dateString;
            });

            if (activity) {
                dayBox.classList.add("has-activity");
                const label = document.createElement("span");
                label.className = "ac-day-text";
                label.textContent = activity.text;
                dayBox.appendChild(label);
            }

            dayBox.addEventListener("click", function () {
                document.querySelectorAll(".ac-days div").forEach(function (box) {
                    box.classList.remove("is-selecting");
                });
                dayBox.classList.add("is-selecting");

                dateInput.value = dateString;
                editingIndex = activities.findIndex(function (item) {
                    return item.datum === dateString;
                });

                if (editingIndex !== -1) {
                    modalTitle.textContent = "Hantera aktivitet";
                    textInput.value = activities[editingIndex].text;
                    deleteActivity.hidden = false;
                } else {
                    modalTitle.textContent = "Lägg till aktivitet";
                    textInput.value = "";
                    deleteActivity.hidden = true;
                }

                modal.hidden = false;
                textInput.focus();
            });

            dagarBehallare.appendChild(dayBox);
        }
    }

    closeModal.addEventListener("click", function () {
        modal.hidden = true;
        textInput.value = "";
        editingIndex = -1;
    });

    saveActivity.addEventListener("click", function () {
        const text = textInput.value.trim();
        const date = dateInput.value;
        if (!date || !text) return;

        if (editingIndex === -1) {
            activities.push({ datum: date, text: text });
        } else {
            activities[editingIndex] = { datum: date, text: text };
        }

        localStorage.setItem("kalender_aktiviteter", JSON.stringify(activities));
        modal.hidden = true;
        textInput.value = "";
        renderCalendar(shownYear, shownMonth);
    });

    deleteActivity.addEventListener("click", function () {
        if (editingIndex === -1) return;

        activities.splice(editingIndex, 1);
        localStorage.setItem("kalender_aktiviteter", JSON.stringify(activities));
        modal.hidden = true;
        textInput.value = "";
        editingIndex = -1;
        renderCalendar(shownYear, shownMonth);
    });

    prevKnapp.addEventListener("click", function () {
        shownMonth--;
        if (shownMonth < 0) {
            shownMonth = 11;
            shownYear--;
        }
        renderCalendar(shownYear, shownMonth);
    });

    nextKnapp.addEventListener("click", function () {
        shownMonth++;
        if (shownMonth > 11) {
            shownMonth = 0;
            shownYear++;
        }
        renderCalendar(shownYear, shownMonth);
    });

    renderCalendar(shownYear, shownMonth);
})();

(function () {
    const form = document.getElementById("feed-form");
    const tableBody = document.getElementById("feed-table-body");
    const emptyMessage = document.getElementById("feed-empty-message");
    if (!form || !tableBody || !emptyMessage) return;

    const feedTable = tableBody.closest(".foderstat");
    const storageKey = "foderstat";
    const nameInput = document.getElementById("feed-name");
    const amountInput = document.getElementById("feed-amount");
    const unitInput = document.getElementById("feed-unit");
    const timeInput = document.getElementById("feed-time");
    const units = ["kg", "g", "dl", "ml", "st/portion"];
    let feeds = [];

    try {
        const savedFeeds = JSON.parse(localStorage.getItem(storageKey));
        if (Array.isArray(savedFeeds)) {
            feeds = savedFeeds.filter(function (feed) {
                return feed &&
                    typeof feed.namn === "string" &&
                    typeof feed.mangd === "number" &&
                    typeof feed.tid === "string";
            }).map(function (feed) {
                return {
                    ...feed,
                    enhet: units.includes(feed.enhet) ? feed.enhet : "kg"
                };
            });
        }
    } catch (error) {
        localStorage.removeItem(storageKey);
    }

    function saveFeeds() {
        localStorage.setItem(storageKey, JSON.stringify(feeds));
    }

    function getTimeLabel(value) {
        const timeOption = Array.from(timeInput.options).find(function (option) {
            return option.value === value;
        });
        return timeOption ? timeOption.textContent : value;
    }

    function makeTimeSelect(value) {
        const select = document.createElement("select");
        Array.from(timeInput.options).forEach(function (timeOption) {
            const option = document.createElement("option");
            option.value = timeOption.value;
            option.textContent = timeOption.textContent;
            option.selected = timeOption.value === value;
            select.appendChild(option);
        });
        select.setAttribute("aria-label", "Tid på dagen");
        return select;
    }

    function makeUnitSelect(value) {
        const select = document.createElement("select");
        units.forEach(function (unit) {
            const option = document.createElement("option");
            option.value = unit;
            option.textContent = unit;
            option.selected = unit === value;
            select.appendChild(option);
        });
        select.setAttribute("aria-label", "Mängdenhet");
        return select;
    }

    function renderFeeds() {
        tableBody.replaceChildren();
        feedTable.classList.remove("is-editing");
        emptyMessage.hidden = feeds.length > 0;

        feeds.forEach(function (feed, index) {
            const row = document.createElement("tr");
            const nameCell = document.createElement("td");
            const amountCell = document.createElement("td");
            const timeCell = document.createElement("td");
            const actionsCell = document.createElement("td");
            const editButton = document.createElement("button");
            const deleteButton = document.createElement("button");

            nameCell.textContent = feed.namn;
            amountCell.textContent = `${feed.mangd} ${feed.enhet}`;
            timeCell.textContent = getTimeLabel(feed.tid);

            editButton.type = "button";
            editButton.textContent = "Ändra";
            editButton.addEventListener("click", function () {
                const nameEditor = document.createElement("input");
                const amountEditor = document.createElement("input");
                const unitEditor = makeUnitSelect(feed.enhet);
                const amountEditorGroup = document.createElement("div");
                const timeEditor = makeTimeSelect(feed.tid);
                const saveButton = document.createElement("button");
                const cancelButton = document.createElement("button");
                const editActionsRow = document.createElement("tr");
                const editActionsCell = document.createElement("td");
                const editActions = document.createElement("div");

                nameEditor.type = "text";
                nameEditor.maxLength = 80;
                nameEditor.value = feed.namn;
                nameEditor.setAttribute("aria-label", "Fodernamn");

                amountEditor.type = "number";
                amountEditor.min = "0.01";
                amountEditor.step = "any";
                amountEditor.value = String(feed.mangd);
                amountEditor.setAttribute("aria-label", "Mängd");

                saveButton.type = "button";
                saveButton.textContent = "Spara";
                cancelButton.type = "button";
                cancelButton.textContent = "Avbryt";
                editActionsRow.className = "foderstat-edit-actions-row";
                editActionsCell.colSpan = 3;
                editActions.className = "foderstat-edit-actions";
                amountEditorGroup.className = "foderstat-edit-amount";
                amountEditorGroup.append(amountEditor, unitEditor);
                editActions.append(saveButton, cancelButton);
                editActionsCell.appendChild(editActions);
                editActionsRow.appendChild(editActionsCell);

                feedTable.classList.add("is-editing");
                nameCell.replaceChildren(nameEditor);
                amountCell.replaceChildren(amountEditorGroup);
                timeCell.replaceChildren(timeEditor);
                actionsCell.replaceChildren();
                tableBody.insertBefore(editActionsRow, row.nextSibling);

                saveButton.addEventListener("click", function () {
                    const name = nameEditor.value.trim();
                    const amount = Number(amountEditor.value);
                    if (!name || !Number.isFinite(amount) || amount <= 0) return;

                    feeds[index] = {
                        namn: name,
                        mangd: amount,
                        enhet: unitEditor.value,
                        tid: timeEditor.value
                    };
                    saveFeeds();
                    renderFeeds();
                });

                cancelButton.addEventListener("click", renderFeeds);
            });

            deleteButton.type = "button";
            deleteButton.textContent = "Ta bort";
            deleteButton.addEventListener("click", function () {
                feeds.splice(index, 1);
                saveFeeds();
                renderFeeds();
            });

            actionsCell.append(editButton, deleteButton);
            row.append(nameCell, amountCell, timeCell, actionsCell);
            tableBody.appendChild(row);
        });
    }

    form.addEventListener("submit", function (event) {
        event.preventDefault();
        const name = nameInput.value.trim();
        const amount = Number(amountInput.value);
        if (!name || !Number.isFinite(amount) || amount <= 0) return;

        feeds.push({
            namn: name,
            mangd: amount,
            enhet: unitInput.value,
            tid: timeInput.value
        });
        saveFeeds();
        renderFeeds();
        form.reset();
    });

    renderFeeds();
})();

