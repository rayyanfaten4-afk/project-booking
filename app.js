const STORAGE_KEY = "aqsa_project_bookings_v1";

const SCHEDULE_CONFIG = {
  workStart: "08:00",
  workEnd: "15:00",
  breakStart: "11:00",
  breakEnd: "12:00",
  slotMinutes: 20,
  studentIdLength: 8
};

const COURSES = [
  { id: "MIS-231", code: "MIS 231", name: "برمجة صفحات الويب" },
  { id: "MIS-232", code: "MIS 232", name: "قواعد البيانات" },
  { id: "MIS-331", code: "MIS 331", name: "تحليل وتصميم النظم" }
];

const LECTURERS = [
  {
    id: "L-1",
    name: "د. أحمد علي",
    courseIds: ["MIS-231", "MIS-331"],
    days: [
      { date: "2027-01-10", label: "الأحد" },
      { date: "2027-01-11", label: "الاثنين" }
    ]
  },
  {
    id: "L-2",
    name: "د. سارة محمود",
    courseIds: ["MIS-231", "MIS-232"],
    days: [
      { date: "2027-01-10", label: "الأحد" },
      { date: "2027-01-12", label: "الثلاثاء" }
    ]
  },
  {
    id: "L-3",
    name: "د. محمد حسن",
    courseIds: ["MIS-232", "MIS-331"],
    days: [
      { date: "2027-01-11", label: "الاثنين" },
      { date: "2027-01-13", label: "الأربعاء" }
    ]
  }
];

const state = {
  step: 1,
  courseId: null,
  lecturerId: null,
  date: null,
  slotKey: null
};

// تحويل HH:MM إلى دقائق
function toMinutes(timeStr) {
  const [h, m] = timeStr.split(":").map(Number);
  return h * 60 + m;
}

function toTimeStr(mins) {
  const h = String(Math.floor(mins / 60)).padStart(2, "0");
  const m = String(mins % 60).padStart(2, "0");
  return `${h}:${m}`;
}

function generateSlots() {
  const start = toMinutes(SCHEDULE_CONFIG.workStart);
  const end = toMinutes(SCHEDULE_CONFIG.workEnd);
  const breakStart = toMinutes(SCHEDULE_CONFIG.breakStart);
  const breakEnd = toMinutes(SCHEDULE_CONFIG.breakEnd);
  const step = SCHEDULE_CONFIG.slotMinutes;

  const items = [];
  let breakInserted = false;

  for (let t = start; t + step <= end; t += step) {
    const slotEnd = t + step;
    const overlapsBreak = t < breakEnd && slotEnd > breakStart;

    if (overlapsBreak) {
      if (!breakInserted) {
        items.push({
          type: "break",
          label: `استراحة من ${SCHEDULE_CONFIG.breakStart} إلى ${SCHEDULE_CONFIG.breakEnd}`
        });
        breakInserted = true;
      }
      continue;
    }

    const from = toTimeStr(t);
    const to = toTimeStr(slotEnd);
    items.push({
      type: "slot",
      key: `${from}-${to}`,
      label: `${from} - ${to}`
    });
  }
  return items;
}

function loadBookings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveBookings(bookings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
}

function isSlotBooked(lecturerId, date, slotKey) {
  const bookings = loadBookings();
  return bookings.some(
    (b) => b.lecturerId === lecturerId && b.date === date && b.slotKey === slotKey
  );
}

function showAlert(type, message) {
  const el = document.getElementById("globalAlert");
  el.textContent = message;
  el.className = `alert ${type}`;
}

function clearAlert() {
  const el = document.getElementById("globalAlert");
  el.className = "alert hidden";
  el.textContent = "";
}

function goToStep(stepNumber) {
  state.step = stepNumber;
  document.querySelectorAll(".step-panel").forEach((panel) => {
    panel.classList.toggle("active", Number(panel.id.replace("step-", "")) === stepNumber);
  });
  document.querySelectorAll(".step").forEach((btn) => {
    const s = Number(btn.dataset.step);
    btn.classList.toggle("active", s === stepNumber);
    if (s <= stepNumber) btn.disabled = false;
  });
}

function renderCourses() {
  const grid = document.getElementById("coursesGrid");
  grid.innerHTML = "";

  COURSES.forEach((course) => {
    const lecturersCount = LECTURERS.filter((l) => l.courseIds.includes(course.id)).length;
    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
      <div>
        <span class="card-code">${course.code}</span>
        <h3>${course.name}</h3>
        <p>عدد المحاضرين: ${lecturersCount}</p>
      </div>
      <button type="button" class="btn btn-primary">اختيار المساق</button>
    `;
    card.querySelector("button").addEventListener("click", () => {
      state.courseId = course.id;
      state.lecturerId = null;
      state.date = null;
      state.slotKey = null;
      clearAlert();
      renderLecturers();
      goToStep(2);
    });
    grid.appendChild(card);
  });
}

function renderLecturers() {
  const course = COURSES.find((c) => c.id === state.courseId);
  document.getElementById("selectedCourseLabel").textContent = `المساق: ${course.name}`;

  const grid = document.getElementById("lecturersGrid");
  grid.innerHTML = "";

  const filtered = LECTURERS.filter((l) => l.courseIds.includes(state.courseId));
  filtered.forEach((lecturer) => {
    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
      <div>
        <span class="card-code">محاضر</span>
        <h3>${lecturer.name}</h3>
        <p>عدد أيام المناقشة: ${lecturer.days.length}</p>
      </div>
      <button type="button" class="btn btn-primary">اختيار المحاضر</button>
    `;
    card.querySelector("button").addEventListener("click", () => {
      state.lecturerId = lecturer.id;
      state.date = null;
      state.slotKey = null;
      clearAlert();
      renderDays();
      goToStep(3);
    });
    grid.appendChild(card);
  });
}

function renderDays() {
  const course = COURSES.find((c) => c.id === state.courseId);
  const lecturer = LECTURERS.find((l) => l.id === state.lecturerId);
  document.getElementById("selectedLecturerLabel").textContent = `${course.name} — ${lecturer.name}`;

  const grid = document.getElementById("daysGrid");
  grid.innerHTML = "";

  const allSlots = generateSlots().filter((s) => s.type === "slot");

  lecturer.days.forEach((day) => {
    const bookedCount = allSlots.filter((s) => isSlotBooked(lecturer.id, day.date, s.key)).length;
    const availableCount = allSlots.length - bookedCount;

    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
      <div>
        <span class="card-code">${day.date}</span>
        <h3>${day.label}</h3>
        <p>${availableCount} فترة متاحة</p>
      </div>
      <button type="button" class="btn btn-primary">اختيار اليوم</button>
    `;
    card.querySelector("button").addEventListener("click", () => {
      state.date = day.date;
      state.slotKey = null;
      clearAlert();
      renderSlots();
      goToStep(4);
    });
    grid.appendChild(card);
  });
}

function renderSlots() {
  const course = COURSES.find((c) => c.id === state.courseId);
  const lecturer = LECTURERS.find((l) => l.id === state.lecturerId);
  const day = lecturer.days.find((d) => d.date === state.date);

  document.getElementById("selectedDayLabel").textContent =
    `${course.name}، ${lecturer.name}، ${day.label} ${day.date}`;
  document.getElementById("slotDurationText").textContent =
    `${SCHEDULE_CONFIG.slotMinutes} دقيقة لكل فترة`;

  const container = document.getElementById("slotsContainer");
  container.innerHTML = "";

  const items = generateSlots();
  items.forEach((item) => {
    if (item.type === "break") {
      const div = document.createElement("div");
      div.className = "break-banner";
      div.textContent = item.label;
      container.appendChild(div);
      return;
    }

    const booked = isSlotBooked(lecturer.id, state.date, item.key);
    const selected = state.slotKey === item.key && !booked;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `slot-btn ${booked ? "booked" : selected ? "selected" : ""}`;
    btn.disabled = booked;
    btn.innerHTML = `${item.label}<small>${booked ? "محجوز" : selected ? "مختار" : "متاح"}</small>`;

    btn.addEventListener("click", () => {
      state.slotKey = item.key;
      clearAlert();
      renderSlots();
      openFormForSelectedSlot();
    });

    container.appendChild(btn);
  });

  if (!state.slotKey || isSlotBooked(lecturer.id, state.date, state.slotKey)) {
    document.getElementById("emptySlotNotice").classList.remove("hidden");
    document.getElementById("bookingForm").classList.add("hidden");
  }
}

function openFormForSelectedSlot() {
  document.getElementById("emptySlotNotice").classList.add("hidden");
  document.getElementById("bookingForm").classList.remove("hidden");
  document.getElementById("chosenSlotText").textContent = state.slotKey.replace("-", " إلى ");
}

function setFieldError(id, msg) {
  const input = document.getElementById(id);
  const err = document.querySelector(`[data-error-for="${id}"]`);
  input.classList.toggle("invalid", Boolean(msg));
  err.textContent = msg || "";
}

function validateForm() {
  const nameVal = document.getElementById("studentName").value.trim();
  const idVal = document.getElementById("studentId").value.trim();
  const emailVal = document.getElementById("studentEmail").value.trim();
  const titleVal = document.getElementById("projectTitle").value.trim();

  let valid = true;

  const nameRegex = /^[\u0600-\u06FFa-zA-Z\s]+$/;
  if (!nameVal) {
    setFieldError("studentName", "الاسم الكامل مطلوب.");
    valid = false;
  } else if (nameVal.length < 3 || nameVal.length > 100 || !nameRegex.test(nameVal)) {
    setFieldError("studentName", "أدخل اسماً من 3 إلى 100 حرف (عربي/إنجليزي بدون أرقام).");
    valid = false;
  } else {
    setFieldError("studentName", "");
  }

  const idRegex = new RegExp(`^\\d{${SCHEDULE_CONFIG.studentIdLength}}$`);
  if (!idRegex.test(idVal)) {
    setFieldError("studentId", `الرقم الجامعي يجب أن يتكون من ${SCHEDULE_CONFIG.studentIdLength} أرقام فقط.`);
    valid = false;
  } else {
    setFieldError("studentId", "");
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailVal || emailVal.length > 100 || !emailRegex.test(emailVal)) {
    setFieldError("studentEmail", "أدخل بريداً إلكترونياً صحيحاً (بحد أقصى 100 حرف).");
    valid = false;
  } else {
    setFieldError("studentEmail", "");
  }

  if (titleVal.length < 5 || titleVal.length > 100) {
    setFieldError("projectTitle", "عنوان المشروع يجب أن يكون بين 5 و100 حرف.");
    valid = false;
  } else {
    setFieldError("projectTitle", "");
  }

  return { valid, data: { nameVal, idVal, emailVal, titleVal } };
}

function bindEvents() {
  document.querySelectorAll("[data-back]").forEach((btn) => {
    btn.addEventListener("click", () => {
      clearAlert();
      goToStep(Number(btn.dataset.back));
      if (state.step === 3) renderDays();
    });
  });

  document.querySelectorAll(".stepper .step").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.disabled) return;
      clearAlert();
      goToStep(Number(btn.dataset.step));
    });
  });

  document.getElementById("bookingForm").addEventListener("submit", (e) => {
    e.preventDefault();
    clearAlert();

    if (!state.slotKey) {
      showAlert("error", "يرجى اختيار فترة زمنية متاحة أولاً.");
      return;
    }

    const { valid, data } = validateForm();
    if (!valid) {
      showAlert("error", "يرجى تصحيح الأخطاء الظاهرة في النموذج.");
      return;
    }

    if (isSlotBooked(state.lecturerId, state.date, state.slotKey)) {
      showAlert("error", "عذراً، هذه الفترة أصبحت محجوزة مسبقاً.");
      renderSlots();
      return;
    }

    const bookings = loadBookings();
    bookings.push({
      id: Date.now(),
      courseId: state.courseId,
      lecturerId: state.lecturerId,
      date: state.date,
      slotKey: state.slotKey,
      studentName: data.nameVal,
      studentId: data.idVal,
      studentEmail: data.emailVal,
      projectTitle: data.titleVal,
      createdAt: new Date().toISOString()
    });
    saveBookings(bookings);

    state.slotKey = null;
    e.target.reset();
    renderSlots();
    showAlert("success", "تم تأكيد الحجز وحفظه محلياً بنجاح.");
  });
}

renderCourses();
bindEvents();
