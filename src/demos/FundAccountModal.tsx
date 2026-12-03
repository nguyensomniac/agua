import { useState } from "react";
import {
  Button,
  command,
  createLexicon,
  data,
  label,
  List,
  ListItem,
  Modal,
  prose,
  TextField,
} from "../agua";

const fundingLexicon = createLexicon({
  nouns: {
    identity: { singular: "identity", countable: false },
    account: { singular: "account", plural: "accounts", article: "an", countable: true },
    address: { singular: "address", plural: "addresses", article: "an", countable: true },
    deposit: { singular: "deposit", plural: "deposits", article: "a", countable: true },
  },
  verbs: {
    verify: { base: "verify", gerund: "verifying", past: "verified", danger: "safe", objects: ["identity"] },
    fund: { base: "fund", gerund: "funding", past: "funded", danger: "safe", objects: ["account"] },
    copy: { base: "copy", gerund: "copying", past: "copied", danger: "safe", objects: ["address"] },
    confirm: { base: "confirm", gerund: "confirming", past: "confirmed", danger: "safe", objects: ["deposit"] },
  },
});

const verifyIdentity = fundingLexicon.action("verify", "identity");
const fundAccount = fundingLexicon.action("fund", "account");
const copyAddress = fundingLexicon.action("copy", "address");
const confirmDeposit = fundingLexicon.action("confirm", "deposit");

export type FundingMethod = "bank" | "card" | "crypto";
type FiatMethod = "bank" | "card";

/**
 * Discriminated union state machine:
 * `kyc` only accepts `FiatMethod` ("bank" | "card") —
 * routing "crypto" into KYC is unrepresentable in TypeScript.
 */
type FundingStep =
  | { kind: "choose-method" }
  | { kind: "kyc"; method: FiatMethod }
  | { kind: "fiat-details"; method: FiatMethod }
  | { kind: "crypto-deposit" }
  | { kind: "done"; method: FundingMethod; netAmount: number };

const CRYPTO_ADDRESS = "0x71C9...4F2a9E8b10B3c891A2";
const FULL_CRYPTO_ADDRESS = "0x71C9d48a20b5E7f12349F2a9E8b10B3c891A2";

function parseAmount(raw: string): number {
  const n = Number(raw.replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function formatUsd(amount: number): string {
  return amount.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export type FundAccountModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kycVerified: boolean;
  onKycVerified: () => void;
  onFunded: (payload: {
    method: FundingMethod;
    amount: number;
    label: string;
  }) => void;
};

export function FundAccountModal({
  open,
  onOpenChange,
  kycVerified,
  onKycVerified,
  onFunded,
}: FundAccountModalProps) {
  const [step, setStep] = useState<FundingStep>({ kind: "choose-method" });
  const [pending, setPending] = useState(false);

  const [legalName, setLegalName] = useState("");
  const [dob, setDob] = useState("");
  const [ssnLast4, setSsnLast4] = useState("");
  const [kycAttempted, setKycAttempted] = useState(false);

  const [amountInput, setAmountInput] = useState("2,500");
  const [cardLast4, setCardLast4] = useState("4242");
  const [amountAttempted, setAmountAttempted] = useState(false);

  const [copied, setCopied] = useState(false);

  function resetAndClose() {
    setPending(false);
    setKycAttempted(false);
    setAmountAttempted(false);
    setCopied(false);
    setStep({ kind: "choose-method" });
    onOpenChange(false);
  }

  function handleSelectMethod(method: FundingMethod) {
    if (method === "crypto") {
      setStep({ kind: "crypto-deposit" });
      return;
    }
    if (!kycVerified) {
      setKycAttempted(false);
      setStep({ kind: "kyc", method });
      return;
    }
    setAmountAttempted(false);
    setStep({ kind: "fiat-details", method });
  }

  const nameError =
    kycAttempted && legalName.trim().split(/\s+/).length < 2
      ? label("Enter your first and last legal name")
      : undefined;
  const dobError =
    kycAttempted && !/^\d{2}\/\d{2}\/\d{4}$/.test(dob.trim())
      ? label("Use MM/DD/YYYY format")
      : undefined;
  const ssnError =
    kycAttempted && !/^\d{4}$/.test(ssnLast4.trim())
      ? label("Enter the last 4 digits")
      : undefined;

  function handleSubmitKyc(method: FiatMethod) {
    setKycAttempted(true);
    const validName = legalName.trim().split(/\s+/).length >= 2;
    const validDob = /^\d{2}\/\d{2}\/\d{4}$/.test(dob.trim());
    const validSsn = /^\d{4}$/.test(ssnLast4.trim());
    if (!validName || !validDob || !validSsn) return;

    setPending(true);
    window.setTimeout(() => {
      setPending(false);
      onKycVerified();
      setStep({ kind: "fiat-details", method });
    }, 850);
  }

  const parsedAmount = parseAmount(amountInput);
  const amountError =
    amountAttempted && parsedAmount < 10
      ? label("Minimum deposit is $10")
      : undefined;

  function handleSubmitFiat(method: FiatMethod) {
    setAmountAttempted(true);
    if (parsedAmount < 10) return;

    const feeRate = method === "card" ? 0.024 : 0;
    const netAmount = parsedAmount * (1 - feeRate);

    setPending(true);
    window.setTimeout(() => {
      setPending(false);
      onFunded({
        method,
        amount: netAmount,
        label:
          method === "bank"
            ? "Chase Checking ·· 8192"
            : `Visa Debit ·· ${cardLast4.slice(-4) || "4242"}`,
      });
      setStep({ kind: "done", method, netAmount });
    }, 900);
  }

  function handleConfirmCrypto() {
    const cryptoAmount = 5000;
    setPending(true);
    window.setTimeout(() => {
      setPending(false);
      onFunded({
        method: "crypto",
        amount: cryptoAmount,
        label: "USDC · Base network",
      });
      setStep({ kind: "done", method: "crypto", netAmount: cryptoAmount });
    }, 950);
  }

  function handleCopyAddress() {
    void navigator.clipboard?.writeText(FULL_CRYPTO_ADDRESS);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  if (step.kind === "choose-method") {
    return (
      <Modal
        open={open}
        onOpenChange={(next) => {
          if (!next) resetAndClose();
        }}
        size="md"
        title={label("Fund account")}
        description={prose(
          "Choose how to add funds. Bank and card deposits require a one-time identity check.",
        )}
        body={
          <List surface="glass" aria-label={label("Funding methods")}>
            <ListItem
              kind="action"
              leading={{ kind: "monogram", text: "BK" }}
              title={label("Bank account")}
              subtitle={label("0% fee · ACH transfer · 1–3 business days")}
              trailing={
                kycVerified
                  ? { kind: "badge", label: label("Verified"), intent: "positive" }
                  : { kind: "badge", label: label("KYC required"), intent: "warning" }
              }
              onPress={() => handleSelectMethod("bank")}
            />
            <ListItem
              kind="action"
              leading={{ kind: "monogram", text: "CD" }}
              title={label("Debit or credit card")}
              subtitle={label("2.4% fee · Instant availability")}
              trailing={
                kycVerified
                  ? { kind: "badge", label: label("Verified"), intent: "positive" }
                  : { kind: "badge", label: label("KYC required"), intent: "warning" }
              }
              onPress={() => handleSelectMethod("card")}
            />
            <ListItem
              kind="action"
              leading={{ kind: "monogram", text: "US" }}
              title={label("Crypto (USDC)")}
              subtitle={label("0% fee · Base network · ~15 seconds")}
              trailing={{ kind: "badge", label: label("No KYC"), intent: "positive" }}
              onPress={() => handleSelectMethod("crypto")}
            />
          </List>
        }
        footer={{
          primary: {
            command: command("Cancel"),
            intent: "neutral",
            onPress: resetAndClose,
          },
        }}
      />
    );
  }

  if (step.kind === "kyc") {
    const methodLabel = step.method === "bank" ? "bank account" : "card";
    return (
      <Modal
        open={open}
        onOpenChange={(next) => {
          if (!next) resetAndClose();
        }}
        size="sm"
        title={label("Verify your identity")}
        description={prose(
          `Federal regulations require a one-time check before funding via ${methodLabel}.`,
        )}
        body={
          <div className="fund-form-stack">
            <TextField
              label={label("Full legal name")}
              value={legalName}
              onChange={setLegalName}
              placeholder={data("Ada Lovelace")}
              error={nameError}
              disabled={pending}
            />
            <div className="fund-form-row">
              <TextField
                label={label("Date of birth")}
                value={dob}
                onChange={setDob}
                placeholder={data("04/12/1994")}
                inputMode="numeric"
                maxLength={10}
                error={dobError}
                disabled={pending}
              />
              <TextField
                label={label("SSN last 4")}
                value={ssnLast4}
                onChange={setSsnLast4}
                placeholder={data("4821")}
                inputMode="numeric"
                maxLength={4}
                error={ssnError}
                disabled={pending}
              />
            </div>
            <Button
              kind="label"
              size="sm"
              variant="ghost"
              command={command("Fill sample details")}
              disabled={pending}
              onPress={() => {
                setLegalName("Ada Lovelace");
                setDob("04/12/1994");
                setSsnLast4("4821");
              }}
            />
          </div>
        }
        footer={{
          secondary: {
            command: command("Back"),
            disabled: pending,
            onPress: () => setStep({ kind: "choose-method" }),
          },
          primary: {
            command: verifyIdentity,
            loading: pending,
            intent: "accent",
            onPress: () => handleSubmitKyc(step.method),
          },
        }}
      />
    );
  }

  if (step.kind === "fiat-details") {
    const isCard = step.method === "card";
    const fee = isCard ? parsedAmount * 0.024 : 0;
    const net = Math.max(0, parsedAmount - fee);

    return (
      <Modal
        open={open}
        onOpenChange={(next) => {
          if (!next) resetAndClose();
        }}
        size="sm"
        title={label(isCard ? "Fund with card" : "Fund from bank")}
        description={prose(
          isCard
            ? "Instant deposit to your Operating account. 2.4% card processing fee applies."
            : "Zero-fee ACH deposit from your linked Chase Checking account.",
        )}
        body={
          <div className="fund-form-stack">
            <TextField
              label={label("Amount (USD)")}
              value={amountInput}
              onChange={setAmountInput}
              inputMode="decimal"
              placeholder={data("2,500")}
              error={amountError}
              hint={label(
                isCard
                  ? `You’ll receive ${formatUsd(net)} after ${formatUsd(fee)} fee`
                  : `You’ll receive ${formatUsd(net)} · 0% fee`,
              )}
              disabled={pending}
            />

            <div className="fund-presets">
              {(["500", "2,500", "10,000"] as const).map((preset) => (
                <Button
                  key={preset}
                  kind="option"
                  size="sm"
                  selected={amountInput === preset}
                  label={data(`$${preset}`)}
                  disabled={pending}
                  onPress={() => setAmountInput(preset)}
                />
              ))}
            </div>

            {isCard ? (
              <TextField
                label={label("Card ending in")}
                value={cardLast4}
                onChange={setCardLast4}
                inputMode="numeric"
                maxLength={4}
                hint={label("Visa Debit · Instant authorization")}
                disabled={pending}
              />
            ) : (
              <List surface="plain">
                <ListItem
                  kind="static"
                  leading={{ kind: "monogram", text: "CH" }}
                  title={label("Chase Checking ·· 8192")}
                  subtitle={label("Identity verified · ACH enabled")}
                  trailing={{ kind: "badge", label: label("Verified"), intent: "positive" }}
                />
              </List>
            )}
          </div>
        }
        footer={{
          secondary: {
            command: command("Back"),
            disabled: pending,
            onPress: () => setStep({ kind: "choose-method" }),
          },
          primary: {
            command: fundAccount,
            loading: pending,
            intent: "positive",
            onPress: () => handleSubmitFiat(step.method),
          },
        }}
      />
    );
  }

  if (step.kind === "crypto-deposit") {
    return (
      <Modal
        open={open}
        onOpenChange={(next) => {
          if (!next) resetAndClose();
        }}
        size="sm"
        title={label("Deposit USDC")}
        description={prose(
          "Send USDC on Base to your treasury address below. No identity check required.",
        )}
        body={
          <div className="fund-form-stack">
            <List surface="plain">
              <ListItem
                kind="static"
                title={label("Network")}
                subtitle={label("Base · ~15s confirmation")}
                trailing={{ kind: "badge", label: data("0% fee"), intent: "positive" }}
              />
              <ListItem
                kind="action"
                title={data(CRYPTO_ADDRESS)}
                subtitle={copied ? copyAddress.completed : label("Tap to copy deposit address")}
                trailing={{
                  kind: "badge",
                  label: label(copied ? "Copied" : "Copy"),
                  intent: copied ? "positive" : "accent",
                }}
                onPress={handleCopyAddress}
              />
            </List>
          </div>
        }
        footer={{
          secondary: {
            command: command("Back"),
            disabled: pending,
            onPress: () => setStep({ kind: "choose-method" }),
          },
          primary: {
            command: confirmDeposit,
            loading: pending,
            intent: "positive",
            onPress: handleConfirmCrypto,
          },
        }}
      />
    );
  }

  return (
    <Modal
      open={open}
      onOpenChange={(next) => {
        if (!next) resetAndClose();
      }}
      size="sm"
      title={fundAccount.completed}
      description={prose(
        `${formatUsd(step.netAmount)} has been credited to your Operating balance.`,
      )}
      body={
        <List surface="plain">
          <ListItem
            kind="static"
            title={label("Method")}
            trailing={{
              kind: "badge",
              label: label(
                step.method === "crypto"
                  ? "USDC · Base"
                  : step.method === "bank"
                    ? "Bank ACH"
                    : "Card",
              ),
              intent: "positive",
            }}
          />
          <ListItem
            kind="static"
            title={label("Credited")}
            trailing={{ kind: "meta", text: data(formatUsd(step.netAmount)) }}
          />
        </List>
      }
      footer={{
        primary: {
          command: command("Done"),
          intent: "accent",
          onPress: resetAndClose,
        },
      }}
    />
  );
}
