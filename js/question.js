const TIME_LIMIT = 15;
const WARNING_TIME = 5;
const NEXT_DELAY = 1500;
const EXIT_DURATION = 400;
const ANSWER_KEYS = ["1", "2", "3", "4"];

class Question {
  constructor(quiz, container, onQuizEnd) {
    this.quiz = quiz;
    this.container = container;
    this.onQuizEnd = onQuizEnd;

    this.questionData = quiz.getCurrentQuestion();
    this.index = quiz.currentQuestionIndex;

    this.question = this.decodeHtml(this.questionData.question);
    this.correctAnswer = this.decodeHtml(this.questionData.correct_answer);
    this.category = this.decodeHtml(this.questionData.category);
    this.difficulty = this.questionData.difficulty;
    this.wrongAnswers = this.questionData.incorrect_answers.map((answer) =>
      this.decodeHtml(answer)
    );
    this.allAnswers = this.shuffleAnswers();

    this.answered = false;
    this.timerInterval = null;
    this.timeRemaining = TIME_LIMIT;

    this.handleKeydown = (event) => {
      if (!ANSWER_KEYS.includes(event.key)) return;
      const buttons = this.container.querySelectorAll(".answer-btn");
      const button = buttons[Number(event.key) - 1];
      if (button) this.checkAnswer(button);
    };
  }

  decodeHtml(html) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    return doc.documentElement.textContent;
  }

  shuffleAnswers() {

    if (this.questionData.type === "boolean") {
      return ["True", "False"];
    }

    const answers = [...this.wrongAnswers, this.correctAnswer];
    for (let i = answers.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [answers[i], answers[j]] = [answers[j], answers[i]];
    }
    return answers;
  }

  getProgress() {
    return Math.round(((this.index + 1) / this.quiz.numberOfQuestions) * 100);
  }

  displayQuestion() {
    const total = this.quiz.numberOfQuestions;
    const current = this.index + 1;

    const answersHtml = this.allAnswers
      .map(
        (answer, i) => `
          <button class="answer-btn" data-answer="${escapeHtml(answer)}">
            <span class="answer-key">${i + 1}</span>
            <span class="answer-text">${escapeHtml(answer)}</span>
          </button>`
      )
      .join("");

    this.container.innerHTML = `
      <div class="game-card question-card">

        <div class="xp-bar-container">
          <div class="xp-bar-header">
            <span class="xp-label"><i class="fa-solid fa-bolt"></i> Progress</span>
            <span class="xp-value">Question ${current}/${total}</span>
          </div>
          <div class="xp-bar">
            <div class="xp-bar-fill" style="width: ${this.getProgress()}%"></div>
          </div>
        </div>

        <div class="stats-row">
          <div class="stat-badge category">
            <i class="fa-solid fa-bookmark"></i>
            <span>${escapeHtml(this.category)}</span>
          </div>
          <div class="stat-badge difficulty ${escapeHtml(this.difficulty)}">
            <i class="fa-solid fa-face-smile"></i>
            <span>${escapeHtml(this.difficulty)}</span>
          </div>
          <div class="stat-badge timer">
            <i class="fa-solid fa-stopwatch"></i>
            <span class="timer-value">${this.timeRemaining}</span>s
          </div>
          <div class="stat-badge counter">
            <i class="fa-solid fa-gamepad"></i>
            <span>${current}/${total}</span>
          </div>
        </div>

        <h2 class="question-text">${escapeHtml(this.question)}</h2>

        <div class="answers-grid">${answersHtml}</div>

        <p class="keyboard-hint">
          <i class="fa-regular fa-keyboard"></i> Press 1-${this.allAnswers.length} to select
        </p>

        <div class="score-panel">
          <div class="score-item">
            <div class="score-item-label">Score</div>
            <div class="score-item-value">${this.quiz.score}</div>
          </div>
        </div>
      </div>
    `;

    this.addEventListeners();
    this.startTimer();
  }

  addEventListeners() {

    this.container.querySelectorAll(".answer-btn").forEach((button) => {
      button.addEventListener("click", () => this.checkAnswer(button));
    });

    document.addEventListener("keydown", this.handleKeydown);
  }

  removeEventListeners() {

    document.removeEventListener("keydown", this.handleKeydown);
  }

  startTimer() {
    const timerBadge = this.container.querySelector(".stat-badge.timer");
    const timerValue = this.container.querySelector(".timer-value");

    this.timerInterval = setInterval(() => {
      this.timeRemaining--;
      timerValue.textContent = this.timeRemaining;

      if (this.timeRemaining <= WARNING_TIME) {
        timerBadge.classList.add("warning");
      }

      if (this.timeRemaining <= 0) {
        this.stopTimer();
        this.handleTimeUp();
      }
    }, 1000);
  }

  stopTimer() {
    clearInterval(this.timerInterval);
  }

  handleTimeUp() {
    if (this.answered) return;
    this.answered = true;
    this.removeEventListeners();

    this.highlightCorrectAnswer();
    this.disableOtherButtons(null);
    playWrongSound();

    const questionText = this.container.querySelector(".question-text");
    questionText.insertAdjacentHTML(
      "beforebegin",
      `<div class="time-up-message">
         <i class="fa-solid fa-clock"></i> TIME'S UP!
       </div>`
    );

    this.animateQuestion();
  }

  checkAnswer(choiceElement) {
    if (this.answered) return;
    this.answered = true;
    this.stopTimer();
    this.removeEventListeners();

    const selectedAnswer = choiceElement.dataset.answer;
    const isCorrect =
      selectedAnswer.toLowerCase() === this.correctAnswer.toLowerCase();

    if (isCorrect) {
      choiceElement.classList.add("correct");
      this.quiz.incrementScore();
      this.updateScoreDisplay();
      playCorrectSound();
    } else {
      choiceElement.classList.add("wrong");
      this.highlightCorrectAnswer();
      playWrongSound();
    }

    this.disableOtherButtons(choiceElement);
    this.animateQuestion();
  }

  updateScoreDisplay() {
    const scoreValue = this.container.querySelector(".score-item-value");
    if (scoreValue) scoreValue.textContent = this.quiz.score;
  }

  highlightCorrectAnswer() {
    this.container.querySelectorAll(".answer-btn").forEach((button) => {
      if (button.dataset.answer.toLowerCase() === this.correctAnswer.toLowerCase()) {
        button.classList.add("correct-reveal");
      }
    });
  }

  disableOtherButtons(selectedButton) {
    this.container.querySelectorAll(".answer-btn").forEach((button) => {
      const keepVisible =
        button === selectedButton || button.classList.contains("correct-reveal");
      if (!keepVisible) button.classList.add("disabled");
    });
  }

  getNextQuestion() {
    if (this.quiz.nextQuestion()) {
      const next = new Question(this.quiz, this.container, this.onQuizEnd);
      next.displayQuestion();
    } else {
      this.container.innerHTML = this.quiz.endQuiz();
      const restartBtn = this.container.querySelector(".btn-restart");
      restartBtn.addEventListener("click", () => this.onQuizEnd());
    }
  }

  animateQuestion(duration = EXIT_DURATION) {
    setTimeout(() => {
      const card = this.container.querySelector(".question-card");
      if (card) card.classList.add("exit");

      setTimeout(() => this.getNextQuestion(), duration);
    }, NEXT_DELAY);
  }
}
