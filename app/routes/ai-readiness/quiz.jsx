import { useState } from 'react';
import { track } from '~/components/analytics';
import { Button } from '~/components/button';
import { Footer } from '~/components/footer';
import { Heading } from '~/components/heading';
import { Icon } from '~/components/icon';
import { Section } from '~/components/section';
import { Text } from '~/components/text';
import styles from './quiz.module.css';

export function scoreQuiz(questions, answers) {
  const max = questions.reduce((sum, q) => sum + Math.max(...q.answers.map(a => a.points)), 0);
  const total = answers.reduce((sum, points) => sum + (points ?? 0), 0);
  return max > 0 ? Math.round((total / max) * 100) : 0;
}

export function pickResult(results, percent) {
  return [...results].sort((a, b) => b.min - a.min).find(r => percent >= r.min) ?? results[0];
}

export function Quiz({ quiz, aiSolutions = [] }) {
  const questions = quiz.questions ?? [];
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState([]);
  const done = step >= questions.length;
  const percent = scoreQuiz(questions, answers);
  const result = done ? pickResult(quiz.results ?? [], percent) : null;

  const choose = (index, points) => {
    const next = [...answers];
    next[index] = points;
    setAnswers(next);
    if (index === questions.length - 1) {
      track('quiz_complete', { score: scoreQuiz(questions, next) });
    }
    setStep(index + 1);
  };

  const restart = () => {
    setAnswers([]);
    setStep(0);
  };

  const contactHref = result
    ? `/contact?type=${encodeURIComponent('AI agents')}&quiz=${encodeURIComponent(`${result.title} (${percent}%)`)}`
    : '/contact';

  return (
    <>
      <Section className={styles.quiz}>
        <div className={styles.header}>
          <p className={styles.eyebrow}>
            <Icon icon="sparkle" size={16} /> Free · 60 seconds · no sign-up
          </p>
          <Heading level={1} as="h1" className={styles.title}>
            {quiz.title}
          </Heading>
          <Text as="p" size="l" className={styles.intro}>
            {quiz.intro}
          </Text>
        </div>

        <div className={styles.card}>
          <div
            className={styles.progress}
            role="progressbar"
            aria-label="Quiz progress"
            aria-valuemin={0}
            aria-valuemax={questions.length}
            aria-valuenow={Math.min(step, questions.length)}
          >
            <span style={{ width: `${(Math.min(step, questions.length) / Math.max(questions.length, 1)) * 100}%` }} />
          </div>

          {!done && questions[step] && (
            <fieldset className={styles.question} key={step}>
              <legend className={styles.questionTitle}>
                <span className={styles.count}>
                  {step + 1} / {questions.length}
                </span>
                {questions[step].question}
              </legend>
              <div className={styles.answers}>
                {questions[step].answers.map(answer => (
                  <button
                    type="button"
                    key={answer.label}
                    className={styles.answer}
                    data-selected={answers[step] === answer.points}
                    onClick={() => choose(step, answer.points)}
                  >
                    {answer.label}
                    <Icon icon="arrow-right" size={18} />
                  </button>
                ))}
              </div>
              {step > 0 && (
                <button type="button" className={styles.back} onClick={() => setStep(step - 1)}>
                  <Icon icon="arrow-left" size={16} /> Back
                </button>
              )}
            </fieldset>
          )}

          {done && result && (
            <div className={styles.result} role="status" aria-live="polite">
              <div className={styles.score} style={{ '--score': percent }}>
                <svg viewBox="0 0 120 120" aria-hidden>
                  <circle cx="60" cy="60" r="52" className={styles.track} />
                  <circle cx="60" cy="60" r="52" className={styles.meter} pathLength="100" />
                </svg>
                <span>
                  <strong>{percent}%</strong>
                  <small>AI-ready</small>
                </span>
              </div>
              <Heading level={3} as="h2" className={styles.resultTitle}>
                {result.title}
              </Heading>
              <Text as="p" size="l" className={styles.intro}>
                {result.body}
              </Text>

              {aiSolutions.length > 0 && (
                <div className={styles.suggestions}>
                  <p className={styles.suggestionsTitle}>Where I’d start for your store</p>
                  <ul>
                    {aiSolutions.slice(0, percent >= 80 ? 3 : 2).map(solution => (
                      <li key={solution.title}>
                        <Icon icon={solution.icon} />
                        <span>
                          <strong>{solution.title}</strong>
                          <small>{solution.summary}</small>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className={styles.actions}>
                <Button href={contactHref} iconEnd="arrow-right" iconHoverShift data-track="cta_quiz_result">
                  Get my AI roadmap
                </Button>
                <Button ghost onClick={restart}>
                  Retake
                </Button>
              </div>
            </div>
          )}
        </div>
      </Section>
      <Footer />
    </>
  );
}
