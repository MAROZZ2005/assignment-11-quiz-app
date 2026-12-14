const quizOptionsForm = document.getElementById("quizOptions");
const playerNameInput = document.getElementById("playerName");
const categoryInput = document.getElementById("categoryMenu");
const difficultyOptions = document.getElementById("difficultyOptions");
const questionsNumber = document.getElementById("questionsNumber");
const startQuizBtn = document.getElementById("startQuiz");
const questionsContainer = document.querySelector(".questions-container");

const MIN_QUESTIONS = 1;
const MAX_QUESTIONS = 50;

let currentQuiz = null;
let formErrorTimeout = null;

function showLoading() {
  questionsContainer.innerHTML = `
    <div class="loading-overlay">
      <div class="loading-spinner"></div>
      <p class="loading-text">Loading Questions...</p>
    </div>
  `;
}

function hideLoading() {
  const overlay = questionsContainer.querySelector(".loading-overlay");
  if (overlay) overlay.remove();
}

function showError(message) {
  questionsContainer.innerHTML = `
    <div class="game-card error-card">
      <div class="error-icon">
        <i class="fa-solid fa-triangle-exclamation"></i>
      </div>
      <h3 class="error-title">Oops! Something went wrong</h3>
      <p class="error-message"></p>
      <button class="btn-play retry-btn">
        <i class="fa-solid fa-rotate-right"></i> Try Again
      </button>
    </div>
  `;

  questionsContainer.querySelector(".error-message").textContent = message;
  questionsContainer
    .querySelector(".retry-btn")
    .addEventListener("click", resetToStart);
}

function getErrorMessage(error) {
  if (error instanceof TypeError) {
    return "Network error. Please check your internet connection and try again.";
  }
  return error.message || "Failed to load questions. Please try again.";
}

function validateForm() {
  const rawValue = questionsNumber.value.trim();

  if (rawValue === "") {
    return { isValid: false, error: "Please enter the number of questions." };
  }

  const value = Number(rawValue);

  if (!Number.isInteger(value)) {
    return { isValid: false, error: "Number of questions must be a whole number." };
  }
  if (value < MIN_QUESTIONS) {
    return { isValid: false, error: `Minimum is ${MIN_QUESTIONS} question.` };
  }
  if (value > MAX_QUESTIONS) {
    return { isValid: false, error: `Maximum is ${MAX_QUESTIONS} questions.` };
  }

  return { isValid: true, error: null };
}

function showFormError(message) {

  clearTimeout(formErrorTimeout);
  quizOptionsForm.querySelector(".form-error")?.remove();

  const errorDiv = document.createElement("div");
  errorDiv.className = "form-error";
  errorDiv.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> <span></span>`;
  errorDiv.querySelector("span").textContent = message;

  startQuizBtn.insertAdjacentElement("beforebegin", errorDiv);

  formErrorTimeout = setTimeout(() => {
    errorDiv.style.transition = "opacity 0.3s ease";
    errorDiv.style.opacity = "0";
    setTimeout(() => errorDiv.remove(), 300);
  }, 3000);
}

function resetToStart() {
  questionsContainer.innerHTML = "";
  quizOptionsForm.classList.remove("hidden");
  currentQuiz = null;
}

async function startQuiz() {

  const { isValid, error } = validateForm();
  if (!isValid) {
    showFormError(error);
    return;
  }

  const playerName = playerNameInput.value.trim() || "Player";
  const category = categoryInput.value;
  const difficulty = difficultyOptions.value;
  const numberOfQuestions = Number(questionsNumber.value);

  currentQuiz = new Quiz(category, difficulty, numberOfQuestions, playerName);
  quizOptionsForm.classList.add("hidden");
  showLoading();

  try {
    const questions = await currentQuiz.getQuestions();
    hideLoading();

    if (!questions || questions.length === 0) {
      throw new Error("No questions found. Try a different setup.");
    }

    const question = new Question(currentQuiz, questionsContainer, resetToStart);
    question.displayQuestion();
  } catch (error) {
    hideLoading();
    showError(getErrorMessage(error));
  }
}

startQuizBtn.addEventListener("click", startQuiz);

[questionsNumber, playerNameInput].forEach((input) => {
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      startQuiz();
    }
  });
});
