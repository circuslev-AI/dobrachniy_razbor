import { useEffect, useMemo, useState } from "react";
import "./styles.css";
import { Button } from "./components/Button";
import { Card } from "./components/Card";
import { LeadForm } from "./components/LeadForm";
import { Progress } from "./components/Progress";
import { QuestionBlock } from "./components/QuestionBlock";
import { ResultMap } from "./components/ResultMap";
import { marriageStatusOptions, testBlocks } from "./data/testData";
import { calculateZoneResults, type ZoneResult } from "./lib/scoring";
import {
  createUserAndPair,
  demoMode,
  getAnswersByPair,
  getPairByInvite,
  getResults,
  isPairCompleted,
  joinPairByInvite,
  saveAnswers,
  saveLead,
  saveResults,
  type AppUser,
  type Pair,
  type ResultRow,
} from "./lib/storage";
import {
  getStartParamToken,
  initTelegramWebApp,
  openInviteLink,
  type TelegramUser,
} from "./lib/telegram";

type Screen =
  | "start"
  | "invite-intro"
  | "profile"
  | "instructions"
  | "questions"
  | "after-first"
  | "waiting"
  | "result"
  | "lead"
  | "lead-thanks";

type Role = "partner_1" | "partner_2";

const botUsername = import.meta.env.VITE_TELEGRAM_BOT_USERNAME || "your_bot_username";

const toResultRows = (pairId: string, zones: ZoneResult[]): ResultRow[] =>
  zones.map((item) => ({
    id:
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    pair_id: pairId,
    block_id: item.blockId,
    partner_1_avg: item.partner1Avg,
    partner_2_avg: item.partner2Avg,
    diff: item.diff,
    zone: item.zone,
  }));

function App() {
  const [screen, setScreen] = useState<Screen>("start");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");
  const [telegramUser, setTelegramUser] = useState<TelegramUser | null>(null);
  const [inviteToken, setInviteToken] = useState<string | null>(null);
  const [pair, setPair] = useState<Pair | null>(null);
  const [user, setUser] = useState<AppUser | null>(null);
  const [role, setRole] = useState<Role>("partner_1");
  const [blockIndex, setBlockIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [zones, setZones] = useState<ZoneResult[]>([]);

  const [name, setName] = useState("");
  const [partnerName, setPartnerName] = useState("");
  const [marriageStatus, setMarriageStatus] = useState(marriageStatusOptions[0]);

  const inviteUrl = useMemo(() => {
    if (!pair?.invite_token) return "";
    return `https://t.me/${botUsername}/app?startapp=pair_${pair.invite_token}`;
  }, [pair?.invite_token]);

  useEffect(() => {
    const tgUser = initTelegramWebApp();
    setTelegramUser(tgUser);
    if (tgUser?.first_name) setName(tgUser.first_name);

    const token = getStartParamToken();
    if (token) {
      setInviteToken(token);
      setScreen("invite-intro");
    }
  }, []);

  const currentBlock = testBlocks[blockIndex];
  const isCurrentBlockComplete =
    Boolean(currentBlock) &&
    currentBlock.questions.every((question) => Boolean(answers[question.id]));

  const createOrJoinPair = async () => {
    setLoading(true);
    setError("");
    try {
      if (!name.trim() || !marriageStatus.trim()) {
        throw new Error("Заполните обязательные поля.");
      }
      if (!inviteToken && !partnerName.trim()) {
        throw new Error("Укажите имя партнёра.");
      }

      if (inviteToken) {
        const joined = await joinPairByInvite({
          inviteToken,
          name: name.trim(),
          marriageStatus,
          telegramId: telegramUser?.id ? String(telegramUser.id) : undefined,
          username: telegramUser?.username,
        });
        setUser(joined.user);
        setPair(joined.pair);
        setRole("partner_2");
      } else {
        const created = await createUserAndPair({
          name: name.trim(),
          partnerName: partnerName.trim(),
          marriageStatus,
          telegramId: telegramUser?.id ? String(telegramUser.id) : undefined,
          username: telegramUser?.username,
        });
        setUser(created.user);
        setPair(created.pair);
        setRole("partner_1");
      }
      setScreen("instructions");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось сохранить данные.");
    } finally {
      setLoading(false);
    }
  };

  const finishQuestionnaire = async () => {
    if (!pair || !user) return;
    setLoading(true);
    setError("");
    try {
      await saveAnswers(pair.id, user.id, role, answers);
      if (role === "partner_1") {
        setScreen("after-first");
        return;
      }

      const allAnswers = await getAnswersByPair(pair.id);
      const calculated = calculateZoneResults(allAnswers.partner1, allAnswers.partner2);
      await saveResults(pair.id, toResultRows(pair.id, calculated));
      setZones(calculated);
      setScreen("result");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось сохранить ответы.");
    } finally {
      setLoading(false);
    }
  };

  const checkResult = async () => {
    if (!pair) return;
    setLoading(true);
    setError("");
    try {
      const completed = await isPairCompleted(pair.id);
      if (!completed) {
        setScreen("waiting");
        return;
      }
      const rows = await getResults(pair.id);
      const mapped: ZoneResult[] = rows.map((row) => ({
        blockId: row.block_id,
        partner1Avg: row.partner_1_avg,
        partner2Avg: row.partner_2_avg,
        diff: row.diff,
        zone: row.zone,
      }));
      setZones(mapped);
      setScreen("result");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось получить результат.");
    } finally {
      setLoading(false);
    }
  };

  const copyInviteLink = async () => {
    if (!inviteUrl) return;
    await navigator.clipboard.writeText(inviteUrl);
  };

  const shareInvite = () => {
    if (!inviteUrl) return;
    const text = encodeURIComponent(
      `Пройди, пожалуйста, мини-тест нашей пары: ${inviteUrl}`,
    );
    openInviteLink(`https://t.me/share/url?url=${encodeURIComponent(inviteUrl)}&text=${text}`);
  };

  const submitLead = async (payload: {
    name: string;
    contact: string;
    interestType: string;
  }) => {
    try {
      await saveLead({
        pair_id: pair?.id ?? null,
        user_id: user?.id ?? null,
        name: payload.name,
        contact: payload.contact,
        interest_type: payload.interestType,
      });
      setScreen("lead-thanks");
    } catch {
      setError("Не удалось отправить заявку. Попробуйте ещё раз.");
    }
  };

  const renderContent = () => {
    if (screen === "start") {
      return (
        <Card>
          <h1>Добрачный мини-разбор пары</h1>
          <p>
            20 вопросов помогут увидеть, где ваши взгляды совпадают, а какие темы
            лучше обсудить до брака: деньги, дети, быт, бывшие партнёры, родственники,
            границы и ожидания.
          </p>
          <p className="muted">
            Это не диагноз и не оценка отношений. Это карта тем для честного
            разговора.
          </p>
          <Button onClick={() => setScreen("profile")}>Начать мини-тест</Button>
          {demoMode ? (
            <p className="demo-warning">
              Демо-режим: данные сохраняются только на этом устройстве. Для
              реального теста с партнёром подключите Supabase.
            </p>
          ) : null}
        </Card>
      );
    }

    if (screen === "invite-intro") {
      return (
        <Card>
          <h1>Вас пригласили пройти добрачный мини-тест пары</h1>
          <p>
            Первый партнёр уже ответил на вопросы. Теперь важно, чтобы вы прошли
            тест самостоятельно и честно.
          </p>
          <p>
            Здесь нет правильных или неправильных ответов. После прохождения вы
            вместе увидите предварительную карту зон риска пары.
          </p>
          <Button
            onClick={async () => {
              if (inviteToken) {
                const foundPair = await getPairByInvite(inviteToken);
                if (!foundPair) {
                  setError("Ссылка приглашения недействительна.");
                  setScreen("start");
                  return;
                }
                if (!partnerName.trim()) setPartnerName(foundPair.partner_1_name);
              }
              setScreen("profile");
            }}
          >
            Начать мини-тест
          </Button>
        </Card>
      );
    }

    if (screen === "profile") {
      return (
        <Card>
          <h1>Данные участника</h1>
          <div className="field">
            <label>Ваше имя</label>
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          {!inviteToken ? (
            <div className="field">
              <label>Имя партнёра</label>
              <input
                value={partnerName}
                onChange={(e) => setPartnerName(e.target.value)}
              />
            </div>
          ) : null}
          <div className="field">
            <label>Вы уже были в браке раньше?</label>
            <select
              value={marriageStatus}
              onChange={(e) => setMarriageStatus(e.target.value)}
            >
              {marriageStatusOptions.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <Button disabled={loading} onClick={createOrJoinPair}>
            Продолжить
          </Button>
        </Card>
      );
    }

    if (screen === "instructions") {
      return (
        <Card>
          <h1>Перед началом</h1>
          <p>
            Отвечайте честно, не пытаясь выбрать «правильный» вариант.
          </p>
          <ul className="clean-list">
            <li>1 — совсем не согласен / не согласна</li>
            <li>2 — скорее не согласен / не согласна</li>
            <li>3 — не уверен / не уверена</li>
            <li>4 — скорее согласен / согласна</li>
            <li>5 — полностью согласен / согласна</li>
          </ul>
          <p>
            Ваш партнёр пройдёт тест отдельно. После этого вы увидите
            предварительную карту зон риска пары.
          </p>
          <Button onClick={() => setScreen("questions")}>Начать вопросы</Button>
        </Card>
      );
    }

    if (screen === "questions" && currentBlock) {
      return (
        <Card>
          <Progress current={blockIndex + 1} total={testBlocks.length} />
          <QuestionBlock
            block={currentBlock}
            answers={answers}
            onAnswer={(questionId, value) =>
              setAnswers((prev) => ({ ...prev, [questionId]: value }))
            }
          />
          <Button
            disabled={!isCurrentBlockComplete || loading}
            onClick={() => {
              if (blockIndex < testBlocks.length - 1) {
                setBlockIndex((prev) => prev + 1);
              } else {
                void finishQuestionnaire();
              }
            }}
          >
            {blockIndex < testBlocks.length - 1 ? "Далее" : "Завершить"}
          </Button>
        </Card>
      );
    }

    if (screen === "after-first") {
      return (
        <Card>
          <h1>Ваши ответы сохранены.</h1>
          <p>
            Теперь важно, чтобы партнёр прошёл этот же мини-тест отдельно и честно.
            После этого вы увидите предварительную карту зон риска вашей пары.
          </p>
          <Button onClick={shareInvite}>Пригласить партнёра</Button>
          <Button variant="secondary" onClick={() => void copyInviteLink()}>
            Скопировать ссылку
          </Button>
          {inviteUrl ? <p className="small-link">{inviteUrl}</p> : null}
          <Button variant="secondary" onClick={() => void checkResult()}>
            Проверить результат
          </Button>
        </Card>
      );
    }

    if (screen === "waiting") {
      return (
        <Card>
          <h1>Пока ждём партнёра</h1>
          <p>
            Ваши ответы уже сохранены. Пока партнёр не прошёл тест, общий результат
            недоступен.
          </p>
          <Button onClick={shareInvite}>Отправить приглашение ещё раз</Button>
          <Button variant="secondary" onClick={() => void copyInviteLink()}>
            Скопировать ссылку
          </Button>
          {inviteUrl ? <p className="small-link">{inviteUrl}</p> : null}
        </Card>
      );
    }

    if (screen === "result") {
      return <ResultMap zones={zones} onOpenLeadForm={() => setScreen("lead")} />;
    }

    if (screen === "lead") {
      return <LeadForm initialName={name} onSubmit={submitLead} />;
    }

    return (
      <Card>
        <h1>Спасибо</h1>
        <p>
          Спасибо. Заявка сохранена. Мы свяжемся с вами и расскажем условия полного
          добрачного разбора.
        </p>
      </Card>
    );
  };

  return (
    <main className="app">
      {error ? <div className="error">{error}</div> : null}
      {loading ? <div className="loading">Сохраняем данные...</div> : null}
      {renderContent()}
    </main>
  );
}

export default App;
