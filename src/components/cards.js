import { LitElement, html, css } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import './card.js';
import { asanas as allAsanas } from '../data/asanas.js';
import { asanas as learningAsanas } from '../data/asanas-to-learn.js';
import { ryt300 } from '../data/ryt300.js';
import { LEARNED_KEY, loadLearned, saveLearned } from '../learned.js';

const searchParams = new URLSearchParams(window.location.search);
const baseAsanas = searchParams.get('learn') === 'on'
  ? learningAsanas
  : allAsanas;

const ryt300Names = new Set(ryt300);
const asanas = searchParams.get('ryt300') === 'on'
  ? baseAsanas.filter((asana) => ryt300Names.has(asana.name))
  : baseAsanas;

// Opanowane asany są ukryte; ?learned=on pokazuje tylko je.
// Listę ustalamy raz, przy wczytaniu strony, więc karta oznaczona
// w trakcie nie znika spod palca, tylko dopiero po odświeżeniu.
const showLearned = searchParams.get('learned') === 'on';
const learnedAtStart = loadLearned();
const pool = asanas.filter((asana) => learnedAtStart.has(asana.name) === showLearned);
const visibleAsanas = searchParams.get('train') === 'on'
  ? getRandomAsanas(pool, 10)
  : pool;

// Link do drugiego widoku, z zachowaniem pozostałych parametrów (learn, ryt300, train)
const otherViewParams = new URLSearchParams(searchParams);
if (showLearned) otherViewParams.delete('learned');
else otherViewParams.set('learned', 'on');
const otherViewHref = `${window.location.pathname}?${otherViewParams}`;

function getRandomAsanas(items, count) {
  const shuffled = [...items];
  const selectionCount = Math.min(count, shuffled.length);

  for (let i = 0; i < selectionCount; i++) {
    const randomIndex = i + Math.floor(Math.random() * (shuffled.length - i));
    [shuffled[i], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[i]];
  }

  return shuffled.slice(0, selectionCount);
}

// ł nie rozkłada się przez NFD, więc podmieniamy je osobno
const normalize = (s) =>
  s.toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ł/g, 'l');

export class Cards extends LitElement {
  static properties = {
    asanas: { type: Array },
    query: { state: true },
    learned: { state: true }
  };

  static styles = css`
    :host {
      width: 100%;
      padding: 20px;
    }

    .nav {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 8px 24px;
      margin-bottom: 16px;
    }

    .nav a {
      color: #ff9800;
      font-size: 14px;
      text-decoration: none;
    }

    .nav a:hover {
      text-decoration: underline;
    }

    .search {
      position: relative;
      max-width: 500px;
      margin: 0 auto 20px;
    }

    input {
      width: 100%;
      box-sizing: border-box;
      padding: 12px 40px 12px 16px;
      font: inherit;
      font-size: 16px;
      color: white;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 152, 0, 0.4);
      border-radius: 8px;
      outline: none;
      transition: border-color 0.2s, box-shadow 0.2s;
    }

    input:focus {
      border-color: #ff9800;
      box-shadow: 0 0 0 3px rgba(255, 152, 0, 0.25);
    }

    input::placeholder {
      color: rgba(255, 255, 255, 0.45);
    }

    input::-webkit-search-cancel-button,
    input::-webkit-search-decoration {
      -webkit-appearance: none;
      display: none;
    }

    .clear {
      position: absolute;
      top: 32%;
      right: 8px;
      transform: translateY(-50%);
      width: 28px;
      height: 28px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
      line-height: 1;
      color: rgba(255, 255, 255, 0.6);
      background: none;
      border: none;
      border-radius: 50%;
      cursor: pointer;
    }

    .clear:hover {
      color: white;
      background: rgba(255, 255, 255, 0.12);
    }

    .count,
    .empty {
      color: rgba(255, 255, 255, 0.6);
      font-size: 14px;
      text-align: center;
    }

    .count {
      margin-top: 8px;
    }

    .empty {
      padding: 40px 0;
      font-size: 16px;
    }

    .asanas {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 20px;
    }

    @media (min-width: 1200px) {
      .asanas {
        grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
      }
    }

    @media (min-width: 1600px) {
      .asanas {
        grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
      }
    }
  `;

  constructor() {
    super();
    this.asanas = visibleAsanas;
    this.query = '';
    this.learned = learnedAtStart;
    // zmiany z innej karty przeglądarki (key === null: wyczyszczono całość)
    this._onStorage = (e) => {
      if (e.key === LEARNED_KEY || e.key === null) this.learned = loadLearned();
    };
  }

  connectedCallback() {
    super.connectedCallback();
    window.addEventListener('storage', this._onStorage);
  }

  disconnectedCallback() {
    window.removeEventListener('storage', this._onStorage);
    super.disconnectedCallback();
  }

  _onLearnedToggle(e) {
    const { name, learned } = e.detail;
    const next = new Set(this.learned);
    if (learned) next.add(name);
    else next.delete(name);
    this.learned = next;
    saveLearned(next);
  }

  get filteredAsanas() {
    const tokens = normalize(this.query).split(/\s+/).filter(Boolean);
    if (!tokens.length) return this.asanas;

    return this.asanas.filter((asana) => {
      const haystack = normalize(`${asana.name} ${asana.polishName}`);
      return tokens.every((token) => haystack.includes(token));
    });
  }

  get emptyMessage() {
    if (this.asanas.length || !asanas.length) return 'Nie znaleziono asan';
    return showLearned
      ? 'Nie masz jeszcze opanowanych asan'
      : 'Wszystkie asany z tej listy są już opanowane 🎉';
  }

  _onInput(e) {
    this.query = e.target.value;
  }

  _clear() {
    this.query = '';
    this.renderRoot.querySelector('input')?.focus();
  }

  render() {
    const filtered = this.filteredAsanas;
    const learnedCount = asanas.filter((asana) => this.learned.has(asana.name)).length;

    return html`
      <nav class="nav">
        <a href="${import.meta.env.BASE_URL}sequencing.html">Reguły sekwencjonowania →</a>
        <a href=${otherViewHref}>${showLearned
          ? '← Asany do nauki'
          : `Opanowane (${learnedCount}) →`}</a>
      </nav>

      <div class="search">
        <input
          type="search"
          placeholder="Szukaj asany..."
          aria-label="Szukaj asany"
          .value=${this.query}
          @input=${this._onInput}>
        ${this.query ? html`
          <button class="clear" aria-label="Wyczyść" @click=${this._clear}>×</button>
        ` : ''}
        ${this.query ? html`
          <div class="count">${filtered.length} z ${this.asanas.length}</div>
        ` : ''}
      </div>

      ${filtered.length === 0 ? html`
        <p class="empty">${this.emptyMessage}</p>
      ` : html`
        <div class="asanas">
          ${repeat(filtered, (asana) => asana.name, (asana) => html`
            <yoga-card
              .asana=${asana}
              .learned=${this.learned.has(asana.name)}
              @learned-toggle=${this._onLearnedToggle}></yoga-card>
          `)}
        </div>
      `}
    `;
  }
}

customElements.define('yoga-cards', Cards);
