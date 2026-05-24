const form = document.getElementById('multiStepForm');
const steps = Array.from(document.querySelectorAll('.form-step'));
const stepIndicators = Array.from(document.querySelectorAll('.step'));
const prevBtn = document.getElementById('prevBtn');
const saveBtn = document.getElementById('saveBtn');
const nextBtn = document.getElementById('nextBtn');
const statusMessage = document.getElementById('statusMessage');
const storageStatus = document.getElementById('storageStatus');
const summaryContainer = document.querySelector('.summary');
const STORAGE_KEY = 'multiStepFormProgress';

let currentStep = 0;

const fields = {
  fullName: '',
  email: '',
  street: '',
  city: '',
  postalCode: '',
  agree: false,
};

function isStorageAvailable() {
  try {
    const testKey = '__storage_test__';
    localStorage.setItem(testKey, testKey);
    localStorage.removeItem(testKey);
    return true;
  } catch (error) {
    console.warn('Local storage is not available', error);
    return false;
  }
}

function loadState() {
  if (!isStorageAvailable()) return;

  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return;

  try {
    const parsed = JSON.parse(saved);
    Object.assign(fields, parsed.fields ?? {});
    currentStep = Number(parsed.currentStep) || 0;
    currentStep = Math.min(Math.max(currentStep, 0), steps.length - 1);
  } catch (error) {
    console.warn('Could not parse saved form data', error);
  }
}

function saveState() {
  if (!isStorageAvailable()) {
    statusMessage.textContent = 'Local storage is blocked or unavailable. Progress cannot be saved.';
    updateStorageStatus(false);
    return;
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      fields,
      currentStep,
      updatedAt: new Date().toISOString(),
    }));
    updateStorageStatus(true);
  } catch (error) {
    console.warn('Error saving form progress', error);
    statusMessage.textContent = 'Unable to save progress to localStorage.';
    updateStorageStatus(false);
  }
}

function updateStorageStatus(saved) {
  if (!storageStatus) return;

  if (saved) {
    storageStatus.style.display = 'none';
  } else {
    storageStatus.style.display = 'block';
    storageStatus.textContent = 'Local storage is not available. Data cannot be saved.';
  }
}

function populateFields() {
  Object.entries(fields).forEach(([name, value]) => {
    const input = form.elements[name];
    if (!input) return;
    if (input.type === 'checkbox') {
      input.checked = Boolean(value);
    } else {
      input.value = value;
    }
  });
}

function updateSummary() {
  summaryContainer.innerHTML = `
    <p><strong>Full Name:</strong> ${fields.fullName || '—'}</p>
    <p><strong>Email:</strong> ${fields.email || '—'}</p>
    <p><strong>Street:</strong> ${fields.street || '—'}</p>
    <p><strong>City:</strong> ${fields.city || '—'}</p>
    <p><strong>Postal Code:</strong> ${fields.postalCode || '—'}</p>
  `;
}

function showStep(index) {
  steps.forEach((step, i) => {
    step.classList.toggle('active', i === index);
    stepIndicators[i].classList.toggle('active', i === index);
  });

  prevBtn.disabled = index === 0;
  nextBtn.textContent = index === steps.length - 1 ? 'Submit' : 'Next';
  updateSummary();
  saveState();
}

function validateStep(index) {
  const step = steps[index];
  const inputs = Array.from(step.querySelectorAll('input'));
  let valid = true;

  inputs.forEach((input) => {
    const error = input.parentElement.querySelector('.error');
    input.classList.remove('invalid');
    if (error) {
      error.style.display = 'none';
    }

    if (input.type === 'checkbox') {
      if (input.required && !input.checked) {
        valid = false;
        input.classList.add('invalid');
        if (error) {
          error.style.display = 'block';
        }
      }
    } else if (!input.value.trim()) {
      valid = false;
      input.classList.add('invalid');
      if (error) {
        error.style.display = 'block';
      }
    } else if (input.type === 'email' && !input.checkValidity()) {
      valid = false;
      input.classList.add('invalid');
      if (error) {
        error.style.display = 'block';
      }
    }
  });

  return valid;
}

function updateFieldState(event) {
  const target = event.target;
  if (!target.name) return;

  if (target.type === 'checkbox') {
    fields[target.name] = target.checked;
  } else {
    fields[target.name] = target.value;
  }

  saveState();
}

function handleNavigation(direction) {
  if (direction === 1 && !validateStep(currentStep)) {
    statusMessage.textContent = 'Please fix the highlighted fields before continuing.';
    return;
  }

  statusMessage.textContent = '';

  if (direction === 1 && currentStep === steps.length - 1) {
    if (!validateStep(currentStep)) return;
    form.requestSubmit();
    return;
  }

  currentStep = Math.min(Math.max(currentStep + direction, 0), steps.length - 1);
  showStep(currentStep);
}

function handleSubmit(event) {
  event.preventDefault();
  if (!validateStep(currentStep)) {
    statusMessage.textContent = 'Please fix validation issues before submitting.';
    return;
  }

  localStorage.removeItem(STORAGE_KEY);
  statusMessage.textContent = 'Your form has been submitted successfully! Progress was saved locally until submission.';
  form.reset();
  Object.keys(fields).forEach((key) => {
    fields[key] = key === 'agree' ? false : '';
  });
  currentStep = 0;
  showStep(currentStep);
}

form.addEventListener('input', updateFieldState);
form.addEventListener('change', updateFieldState);
window.addEventListener('beforeunload', saveState);
prevBtn.addEventListener('click', () => handleNavigation(-1));
saveBtn.addEventListener('click', () => {
  saveState();
});
nextBtn.addEventListener('click', () => handleNavigation(1));
form.addEventListener('submit', handleSubmit);

loadState();
populateFields();
showStep(currentStep);
if (isStorageAvailable()) {
  if (storageStatus) {
    storageStatus.style.display = 'none';
  }
} else {
  updateStorageStatus(false);
}
