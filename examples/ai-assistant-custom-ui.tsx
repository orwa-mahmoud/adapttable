/**
 * A table assistant with no shipped widget.
 *
 * `useTableAssistant` is the whole of the conversation: state, one send at a
 * time, receipts read from what actually happened. Everything below the hook
 * call is ordinary markup this app owns, which is the point — the widget in
 * `@adapttable/<kit>/assistant` is a convenience, never a requirement.
 */
import "@mantine/core/styles.css";

import type {
  AgentSession,
  AssistantAnswer,
  AssistantQuestion,
} from "@adapttable/ai";
import { assistantHttpTransport } from "@adapttable/ai/http";
import {
  type AssistantSuggestion,
  tableAgent,
  useTableAssistant,
} from "@adapttable/ai-react";
import { DataTable } from "@adapttable/mantine";
import { cards } from "@adapttable/mantine/cards";
import { search } from "@adapttable/mantine/search";
import { urlState } from "@adapttable/mantine/url-state";
import { MantineProvider } from "@mantine/core";
import { useMemo, useState } from "react";

interface Order {
  id: string;
  customer: string;
  city: string;
  total: number;
}

const ORDERS: Order[] = [
  { id: "1", customer: "Ada", city: "London", total: 120 },
  { id: "2", customer: "Grace", city: "New York", total: 340 },
];

/**
 * Authored prompts, each naming what it needs.
 *
 * A chip for a capability this table does not offer is hidden rather than
 * shown and refused, and the prompt is written text — never something
 * manufactured from the capability key.
 */
const SUGGESTIONS: AssistantSuggestion[] = [
  {
    id: "group-by-city",
    title: "Group by city",
    prompt: "Group the orders by city.",
    requires: ["view.setGroupBy"],
  },
  {
    id: "pin-customer",
    title: "Pin the customer column",
    prompt: "Pin the customer column to the start.",
    requires: ["view.pinColumn"],
  },
  {
    id: "biggest",
    title: "Find the biggest order",
    prompt: "Which order has the highest total?",
    requires: ["rows.read"],
  },
];

/**
 * The backend asked the reader something. The turn waits for the answer, so a
 * panel that draws no way to give one leaves the reader with Stop alone.
 */
function Question({
  question,
  onAnswer,
}: Readonly<{
  question: AssistantQuestion;
  onAnswer: (answer: AssistantAnswer) => void;
}>) {
  const [text, setText] = useState("");
  return (
    <fieldset>
      <legend>{question.question}</legend>
      {question.options?.map((option) => (
        <button
          key={option.id}
          type="button"
          onClick={() => {
            onAnswer({ optionId: option.id });
          }}
        >
          {option.label}
        </button>
      ))}
      {question.allowFreeText ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (text.trim()) onAnswer({ text });
          }}
        >
          <input
            value={text}
            onChange={(event) => {
              setText(event.target.value);
            }}
            aria-label="Your answer"
          />
          <button type="submit">Answer</button>
        </form>
      ) : null}
    </fieldset>
  );
}

function Panel({ session }: Readonly<{ session: AgentSession | undefined }>) {
  // The endpoint is this app's own backend. A host with no backend passes its
  // own transport instead; nothing here requires HTTP.
  const transport = useMemo(
    () => assistantHttpTransport({ endpoint: "/api/table-agent" }),
    []
  );
  const assistant = useTableAssistant({
    session,
    transport,
    suggestions: SUGGESTIONS,
  });

  return (
    <aside>
      <p>{assistant.status}</p>

      <ol>
        {assistant.messages.map((message) => (
          <li key={message.id}>
            {/* Backend text is untrusted: rendered as text, never as HTML. */}
            <strong>{message.role}</strong> {message.text}
            {message.receipts ? (
              <ul>
                {message.receipts.map((receipt) => (
                  <li key={receipt.idempotencyKey}>
                    {receipt.capabilityKey ?? "action"} — {receipt.status}
                    {receipt.message ? `: ${receipt.message}` : ""}
                  </li>
                ))}
              </ul>
            ) : null}
            {/* A question stays on the message that asks it until answered. */}
            {message.question ? (
              <Question
                question={message.question}
                onAnswer={assistant.answer}
              />
            ) : null}
          </li>
        ))}
      </ol>

      {assistant.messages.length === 0
        ? assistant.suggestions.map((suggestion) => (
            <button
              key={suggestion.id}
              type="button"
              onClick={() => void assistant.runSuggestion(suggestion.id)}
            >
              {suggestion.title}
            </button>
          ))
        : null}

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void assistant.send();
        }}
      >
        <input
          value={assistant.draft}
          onChange={(event) => {
            assistant.setDraft(event.target.value);
          }}
          aria-label="Ask about this table"
        />
        <button type="submit" disabled={assistant.busy}>
          Send
        </button>
        {assistant.busy ? (
          <button type="button" onClick={assistant.stop}>
            Stop
          </button>
        ) : null}
      </form>

      {/* The message is for whoever debugs the connection; the code is what
          your own words for the reader hang on. */}
      {assistant.error ? (
        <p role="alert">
          {assistant.errorCode === "request-failed"
            ? "The assistant could not answer. Try again, or ask in a different way."
            : assistant.error}
        </p>
      ) : null}
    </aside>
  );
}

export function OrdersWithAssistant() {
  // The bridge hands the live session out of the table, so the panel can be a
  // sibling rather than a child of the table's own tree.
  const [session, setSession] = useState<AgentSession | undefined>(undefined);
  const features = useMemo(
    () => [
      urlState(),
      search(),
      cards(),
      tableAgent({ tableId: "orders", bridge: { attach: setSession } }),
    ],
    []
  );

  return (
    <MantineProvider>
      <DataTable
        data={ORDERS}
        columns={[{ key: "customer" }, { key: "city" }, { key: "total" }]}
        rowKey={(row: Order) => row.id}
        features={features}
      />
      <Panel session={session} />
    </MantineProvider>
  );
}
