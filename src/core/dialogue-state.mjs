export class DialogueState {
  #dialogues;
  #completed = new Set();
  #speaker = null;
  #page = 0;

  constructor(dialogues) {
    this.#dialogues = dialogues;
  }

  start(speaker) {
    this.#speaker = speaker;
    this.#page = 0;
    return this.currentLine();
  }

  currentLine() {
    if (!this.#speaker) return null;
    const lines = this.#dialogues[this.#speaker.dialogue];
    const line = lines[this.#page];
    return {
      speaker: this.#speaker,
      text: typeof line === 'string' ? line : line.text,
      ...(line.expression !== undefined && {expression: line.expression}),
      number: this.#page + 1,
      total: lines.length,
      last: this.#page === lines.length - 1
    };
  }

  advance() {
    const line = this.currentLine();
    if (!line) return null;
    if (line.last) {
      this.#completed.add(line.speaker.id);
      this.#speaker = null;
      return null;
    }
    this.#page++;
    return this.currentLine();
  }

  objectiveStatus(goal) {
    if (!goal) return null;
    const done = this.#completed.has(goal.npc);
    return {done, text: done ? goal.done : goal.text};
  }
}
