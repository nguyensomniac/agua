import { useState } from "react";
import {
  Button,
  command,
  ConfirmModal,
  createLexicon,
  data,
  label,
  List,
  ListItem,
  Modal,
  prose,
  TextField,
} from "../agua";
import { FundAccountModal, type FundingMethod } from "./FundAccountModal";

const financeLexicon = createLexicon({
  nouns: {
    transfer: { singular: "transfer", plural: "transfers", article: "a", countable: true },
    card: { singular: "card", plural: "cards", article: "a", countable: true },
    receipt: { singular: "receipt", plural: "receipts", article: "a", countable: true },
  },
  verbs: {
    send: { base: "send", gerund: "sending", past: "sent", danger: "safe", objects: ["transfer"] },
    deposit: { base: "deposit", gerund: "depositing", past: "deposited", danger: "safe", objects: [] },
    freeze: { base: "freeze", gerund: "freezing", past: "frozen", danger: "destructive", objects: ["card"] },
    export: { base: "export", gerund: "exporting", past: "exported", danger: "safe", objects: ["receipt"] },
  },
});

const sendTransfer = financeLexicon.action("send", "transfer");
const depositAction = financeLexicon.action("deposit");
const freezeCard = financeLexicon.action("freeze", "card");
const exportReceipt = financeLexicon.action("export", "receipt");

type Transaction = {
  id: string;
  merchant: string;
  monogram: string;
  subtitle: string;
  amount: string;
  direction: "in" | "out";
  status: "Settled" | "Pending";
  account: string;
  date: string;
};

const TRANSACTIONS: readonly Transaction[] = [
  {
    id: "tx-1",
    merchant: "Stripe Payout",
    monogram: "ST",
    subtitle: "Operating · Instant settlement",
    amount: "+$18,400.00",
    direction: "in",
    status: "Settled",
    account: "Operating ·· 4821",
    date: "Today, 9:14 AM",
  },
  {
    id: "tx-2",
    merchant: "Anthropic API",
    monogram: "AN",
    subtitle: "Corporate Card ·· 9042",
    amount: "-$1,240.00",
    direction: "out",
    status: "Settled",
    account: "Corporate Card ·· 9042",
    date: "Yesterday",
  },
  {
    id: "tx-3",
    merchant: "Mercury Treasury Yield",
    monogram: "MT",
    subtitle: "Monthly dividend · 4.85% APY",
    amount: "+$412.60",
    direction: "in",
    status: "Settled",
    account: "Treasury Vault",
    date: "Dec 1",
  },
  {
    id: "tx-4",
    merchant: "Studio Foundry Wire",
    monogram: "SF",
    subtitle: "Domestic wire · Verification",
    amount: "-$6,500.00",
    direction: "out",
    status: "Pending",
    account: "Operating ·· 4821",
    date: "Nov 30",
  },
  {
    id: "tx-5",
    merchant: "Figma Organization",
    monogram: "FG",
    subtitle: "Corporate Card ·· 9042",
    amount: "-$360.00",
    direction: "out",
    status: "Settled",
    account: "Corporate Card ·· 9042",
    date: "Nov 28",
  },
];

function ArrowUpRightIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none">
      <path
        d="M6.5 13.5L13.5 6.5M13.5 6.5H8M13.5 6.5V12"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ArrowDownLeftIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none">
      <path
        d="M13.5 6.5L6.5 13.5M6.5 13.5H12M6.5 13.5V8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function FinanceApp() {
  const [balance, setBalance] = useState(142860.4);
  const [transactions, setTransactions] = useState<readonly Transaction[]>(TRANSACTIONS);
  const [kycVerified, setKycVerified] = useState(false);
  const [fundOpen, setFundOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [amount, setAmount] = useState("2,500");
  const [recipient, setRecipient] = useState("Treasury Vault");
  const [freezeOpen, setFreezeOpen] = useState(false);
  const [cardFrozen, setCardFrozen] = useState(false);
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);

  function handleSendTransfer() {
    setSending(true);
    window.setTimeout(() => {
      setSending(false);
      setTransferOpen(false);
    }, 900);
  }

  function handleFunded(payload: {
    method: FundingMethod;
    amount: number;
    label: string;
  }) {
    setBalance((prev) => prev + payload.amount);
    const formatted = `+${payload.amount.toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
    const nextTx: Transaction = {
      id: `tx-${Date.now()}`,
      merchant:
        payload.method === "crypto"
          ? "USDC Deposit"
          : payload.method === "bank"
            ? "ACH Deposit"
            : "Card Deposit",
      monogram: payload.method === "crypto" ? "US" : payload.method === "bank" ? "BK" : "CD",
      subtitle: payload.label,
      amount: formatted,
      direction: "in",
      status: payload.method === "bank" ? "Pending" : "Settled",
      account: "Operating ·· 4821",
      date: "Just now",
    };
    setTransactions((prev) => [nextTx, ...prev]);
  }

  const formattedBalance = balance.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return (
    <div className="demo-shell">
      <header className="finance-hero">
        <div className="finance-balance-group">
          <span className="demo-eyebrow">
            Clear · Total balance {kycVerified ? "· KYC verified" : "· Unverified"}
          </span>
          <h1 className="finance-balance">{formattedBalance}</h1>
          <span className="finance-delta">
            +$4,210.18
            <span className="finance-delta-period">last 30 days</span>
          </span>
        </div>

        <div className="demo-actions">
          <Button
            kind="label"
            size="md"
            variant="solid"
            intent="positive"
            leadingIcon={<ArrowDownLeftIcon />}
            command={depositAction}
            onPress={() => setFundOpen(true)}
          />
          <Button
            kind="label"
            size="md"
            variant="solid"
            intent="accent"
            leadingIcon={<ArrowUpRightIcon />}
            command={sendTransfer}
            onPress={() => setTransferOpen(true)}
          />
          {cardFrozen ? (
            <Button
              kind="label"
              size="md"
              variant="glass"
              intent="destructive"
              command={command("Unfreeze card")}
              onPress={() => setCardFrozen(false)}
            />
          ) : (
            <Button
              kind="label"
              size="md"
              variant="glass"
              intent="destructive"
              command={freezeCard}
              onPress={() => setFreezeOpen(true)}
            />
          )}
        </div>
      </header>

      <section className="finance-cards" aria-label="Accounts">
        <div className="finance-card">
          <div className="finance-card-top">
            <span className="finance-card-label">Operating</span>
            <span className="finance-card-sub">·· 4821</span>
          </div>
          <span className="finance-card-amount">$54,210.40</span>
          <span className="finance-card-sub">Checking · Instant wires</span>
        </div>

        <div className="finance-card">
          <div className="finance-card-top">
            <span className="finance-card-label">Treasury Vault</span>
            <span className="finance-card-tag">4.85% APY</span>
          </div>
          <span className="finance-card-amount">$72,150.00</span>
          <span className="finance-card-sub">US T-Bills · Next payout Jan 1</span>
        </div>

        <div className="finance-card">
          <div className="finance-card-top">
            <span className="finance-card-label">Corporate Card</span>
            <span className="finance-card-sub">·· 9042</span>
          </div>
          <span className="finance-card-amount">$16,500.00</span>
          <span className="finance-card-sub">
            {cardFrozen ? "Card frozen · Purchases blocked" : "Available limit · Auto-pay on"}
          </span>
        </div>
      </section>

      <section className="demo-section">
        <div className="demo-section-head">
          <h2 className="demo-section-title">Recent activity</h2>
          <span className="demo-section-meta">{`${transactions.length} transactions`}</span>
        </div>

        <List surface="glass" aria-label={label("Recent activity")}>
          {transactions.map((tx) => (
            <ListItem
              key={tx.id}
              kind="action"
              leading={{ kind: "monogram", text: tx.monogram }}
              title={label(tx.merchant)}
              subtitle={label(`${tx.subtitle} · ${tx.date}`)}
              trailing={
                tx.status === "Pending"
                  ? { kind: "badge", label: label("Pending"), intent: "warning" }
                  : tx.direction === "in"
                    ? { kind: "badge", label: data(tx.amount), intent: "positive" }
                    : { kind: "meta", text: data(tx.amount) }
              }
              onPress={() => setSelectedTx(tx)}
            />
          ))}
        </List>
      </section>

      <Modal
        open={transferOpen}
        onOpenChange={setTransferOpen}
        size="sm"
        title={label("New transfer")}
        description={prose("Instant internal transfers settle immediately with zero fee.")}
        body={
          <>
            <TextField
              label={label("Amount")}
              size="display"
              prefix={data("$")}
              value={amount}
              onChange={setAmount}
              inputMode="decimal"
              placeholder={data("2,500")}
            />
            <List surface="plain" aria-label={label("Destination account")}>
              {(["Treasury Vault", "Tax Reserve", "Operating ·· 4821"] as const).map((acct) => (
                <ListItem
                  key={acct}
                  kind="action"
                  selected={recipient === acct}
                  title={label(acct)}
                  subtitle={label(acct === "Treasury Vault" ? "Earns 4.85% APY" : "Instant settlement")}
                  trailing={
                    recipient === acct
                      ? { kind: "badge", label: label("Selected"), intent: "accent" }
                      : { kind: "chevron" }
                  }
                  onPress={() => setRecipient(acct)}
                />
              ))}
            </List>
          </>
        }
        footer={{
          secondary: {
            command: command("Cancel"),
            disabled: sending,
            onPress: () => setTransferOpen(false),
          },
          primary: {
            command: sendTransfer,
            loading: sending,
            intent: "accent",
            onPress: handleSendTransfer,
          },
        }}
      />

      <Modal
        open={selectedTx !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedTx(null);
        }}
        size="sm"
        title={label(selectedTx?.merchant ?? "Transaction")}
        description={prose(
          selectedTx ? `${selectedTx.amount} · ${selectedTx.date}.` : "Transaction details.",
        )}
        body={
          selectedTx ? (
            <List surface="plain">
              <ListItem
                kind="static"
                title={label("Status")}
                trailing={{
                  kind: "badge",
                  label: label(selectedTx.status),
                  intent: selectedTx.status === "Settled" ? "positive" : "warning",
                }}
              />
              <ListItem
                kind="static"
                title={label("Account")}
                trailing={{ kind: "meta", text: data(selectedTx.account) }}
              />
            </List>
          ) : null
        }
        footer={{
          secondary: {
            command: exportReceipt,
            onPress: () => setSelectedTx(null),
          },
          primary: {
            command: command("Done"),
            intent: "neutral",
            onPress: () => setSelectedTx(null),
          },
        }}
      />

      <FundAccountModal
        open={fundOpen}
        onOpenChange={setFundOpen}
        kycVerified={kycVerified}
        onKycVerified={() => setKycVerified(true)}
        onFunded={handleFunded}
      />

      <ConfirmModal
        open={freezeOpen}
        onOpenChange={setFreezeOpen}
        action={freezeCard}
        consequence={prose(
          "New charges on Corporate Card ·· 9042 will be declined immediately until you unfreeze it.",
        )}
        reversibility="undoable"
        onConfirm={() => {
          setCardFrozen(true);
          setFreezeOpen(false);
        }}
      />
    </div>
  );
}
