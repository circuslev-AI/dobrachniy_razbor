import { conversationQuestions, testBlocks } from "../data/testData";
import {
  getOverallConclusion,
  getTopThreeTopics,
  getZoneDescription,
  type ZoneResult,
} from "../lib/scoring";
import { Card } from "./Card";
import { Button } from "./Button";

type Props = {
  zones: ZoneResult[];
  onOpenLeadForm: () => void;
};

export const ResultMap = ({ zones, onOpenLeadForm }: Props) => {
  const topTopics = getTopThreeTopics(zones);
  const byBlockId = new Map(zones.map((item) => [item.blockId, item]));

  return (
    <div className="stack">
      <Card>
        <h1>Ваш предварительный профиль пары готов</h1>
        <p>
          Мини-тест показал, где ваши взгляды близки, а какие темы лучше обсудить
          до брака.
        </p>
        <p className="muted">
          Это не диагноз и не оценка отношений. Это карта тем для честного
          разговора.
        </p>
        <p className="conclusion">{getOverallConclusion(zones)}</p>
      </Card>

      <Card>
        <h2>Карта 10 зон</h2>
        <div className="zone-list">
          {testBlocks.map((block) => {
            const zoneItem = byBlockId.get(block.id);
            if (!zoneItem) return null;
            const zoneText = getZoneDescription(zoneItem.zone);
            return (
              <article key={block.id} className={`zone zone-${zoneItem.zone}`}>
                <div className="zone-top">
                  <strong>
                    {block.emoji} {block.title}
                  </strong>
                  <span>{zoneText.name}</span>
                </div>
                <p>{zoneText.short}</p>
              </article>
            );
          })}
        </div>
      </Card>

      <Card>
        <h2>Топ-3 темы для разговора</h2>
        <ul className="clean-list">
          {topTopics.map((item) => {
            const block = testBlocks.find((x) => x.id === item.blockId);
            const zone = getZoneDescription(item.zone);
            return (
              <li key={item.blockId}>
                {block?.emoji} {block?.title}: {zone.short}
              </li>
            );
          })}
        </ul>
      </Card>

      <Card>
        <h2>5 вопросов для разговора</h2>
        <ol className="question-list">
          {conversationQuestions.map((question) => (
            <li key={question}>{question}</li>
          ))}
        </ol>
      </Card>

      <Card>
        <h2>Хотите разобрать результат глубже?</h2>
        <p>
          Мини-тест показывает только верхний слой. В бесплатной версии всего 20
          вопросов. Она помогает увидеть первые зоны внимания, но не раскрывает
          всю глубину различий, конкретные ответы партнёров и полный список тем для
          разговора.
        </p>
        <p>
          Полный добрачный разбор включает 108 вопросов по 10 блокам, подробное
          сравнение ответов пары, карту зон риска и список конкретных тем, которые
          важно обсудить до брака.
        </p>
        <Button onClick={onOpenLeadForm}>Получить полный разбор</Button>
      </Card>
    </div>
  );
};
