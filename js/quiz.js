const API_URL = "https://opentdb.com/api.php";
const HIGH_SCORES_KEY = "quizHighScores";
const MAX_HIGH_SCORES = 10;
let memoryScores = [];

const RESPONSE_ERRORS = {
  1: "Not enough questions for this category and difficulty. Try fewer questions or a different setup.",
  2: "Invalid request parameters. Please try again.",
  3: "Session token not found. Please try again.",
  4: "Session token is exhausted. Please try again.",
  5: "Too many requests. Please wait a few seconds and try again.",
};

class Quiz {
  constructor(category, difficulty, numberOfQuestions, playerName) {
    this.category = category;
    this.difficulty = difficulty;
    this.numberOfQuestions = Number(numberOfQuestions);
    this.playerName = playerName;
    this.score = 0;
    this.questions = [];
    this.currentQuestionIndex = 0;
  }

  async getQuestions() {
    const response = await fetch(this.buildApiUrl());

    if (response.status === 429) {
      throw new Error(RESPONSE_ERRORS[5]);
    }
    if (!response.ok) {
      throw new Error(`Server error (${response.status}). Please try again.`);
    }

    const data = await response.json();

    if (data.response_code !== 0) {
      throw new Error(
        RESPONSE_ERRORS[data.response_code] || "Failed to load questions. Please try again."
      );
    }

    this.questions = data.results;
    return this.questions;
  }

  buildApiUrl() {
    const params = new URLSearchParams({
      amount: this.numberOfQuestions,
      difficulty: this.difficulty,
    });

    if (this.category) {
      params.set("category", this.category);
    }

    return `${API_URL}?${params.toString()}`;
  }

  incrementScore() {
    this.score++;
  }

  getCurrentQuestion() {
    return this.questions[this.currentQuestionIndex] ?? null;
  }

  nextQuestion() {
    this.currentQuestionIndex++;
    return !this.isComplete();
  }

  isComplete() {
    return this.currentQuestionIndex >= this.questions.length;
  }

  getScorePercentage() {
    if (!this.numberOfQuestions) return 0;
    return Math.round((this.score / this.numberOfQuestions) * 100);
  }

  saveHighScore() {
    const scores = this.getHighScores();

    scores.push({
      name: this.playerName,
      score: this.score,
      total: this.numberOfQuestions,
      percentage: this.getScorePercentage(),
      difficulty: this.difficulty,
      date: new Date().toISOString(),
    });

    scores.sort((a, b) => b.percentage - a.percentage || b.score - a.score);
    const topScores = scores.slice(0, MAX_HIGH_SCORES);

    try {
      localStorage.setItem(HIGH_SCORES_KEY, JSON.stringify(topScores));
    } catch (error) {
      memoryScores = topScores;
    }
  }

  getHighScores() {
    try {
      const saved = JSON.parse(localStorage.getItem(HIGH_SCORES_KEY));
      return Array.isArray(saved) ? saved : [];
    } catch (error) {
      return [...memoryScores];
    }
  }

  isHighScore() {
    const scores = this.getHighScores();
    if (scores.length < MAX_HIGH_SCORES) return true;
    const lowest = scores[scores.length - 1].percentage;
    return this.getScorePercentage() > lowest;
  }

  endQuiz() {
    const percentage = this.getScorePercentage();

    const previousBest = this.getHighScores()[0];
    const isNewRecord = !previousBest || percentage > previousBest.percentage;

    if (this.isHighScore()) {
      this.saveHighScore();
    }

    const highScores = this.getHighScores();
    const rankClasses = ["gold", "silver", "bronze"];

    const leaderboardItems = highScores
      .map(
        (entry, i) => `
          <li class="leaderboard-item ${rankClasses[i] || ""}">
            <span class="leaderboard-rank">#${i + 1}</span>
            <span class="leaderboard-name">${escapeHtml(entry.name)}</span>
            <span class="leaderboard-score">${entry.percentage}%</span>
          </li>`
      )
      .join("");

    return `
      <div class="game-card results-card">
        <h2 class="results-title">Quiz Complete!</h2>
        <p class="results-score-display">${this.score}/${this.numberOfQuestions}</p>
        <p class="results-percentage">${percentage}% Accuracy</p>

        ${
          isNewRecord
            ? `<div class="new-record-badge">
                 <i class="fa-solid fa-star"></i> New High Score!
               </div>`
            : ""
        }

        <div class="leaderboard">
          <h4 class="leaderboard-title">
            <i class="fa-solid fa-trophy"></i> Leaderboard
          </h4>
          <ul class="leaderboard-list">${leaderboardItems}</ul>
        </div>

        <div class="action-buttons">
          <button class="btn-restart">
            <i class="fa-solid fa-rotate-right"></i> Play Again
          </button>
        </div>
      </div>
    `;
  }
}
