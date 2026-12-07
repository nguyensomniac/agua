import { Button as BaseButton } from "@base-ui/react/button";
import {
  createContext,
  useContext,
  type MouseEventHandler,
  type ReactElement,
  type ReactNode,
} from "react";
import type { Command, Data, Label } from "../copy/types";
import type { AguaButtonIntent, AguaIntent, AguaListSurface } from "../tokens/types";

const InsideListContext = createContext(false);

export type ListLeadingSlot =
  | { readonly kind: "icon"; readonly icon: ReactElement }
  | { readonly kind: "monogram"; readonly text: string };

export type ListBadge = {
  readonly label: Label | Data;
  readonly intent?: AguaIntent;
};

export type ListTrailingDetail =
  | ({ readonly kind: "badge" } & ListBadge)
  | { readonly kind: "meta"; readonly text: Label | Data };

export type ListTrailingSlot =
  | { readonly kind: "chevron" }
  | ({ readonly kind: "badge" } & ListBadge)
  | { readonly kind: "meta"; readonly text: Label | Data }
  | { readonly kind: "shortcut"; readonly keys: readonly string[] }
  | {
      readonly kind: "check";
      /** Defaults to the ListItem's `selected` prop when omitted. */
      readonly checked?: boolean;
      readonly intent?: AguaButtonIntent;
      /** Optional paired badge or meta label rendered before the check indicator. */
      readonly detail?: ListTrailingDetail;
    };

type ListItemBaseProps = {
  title: Label | Data | Command;
  /** Compact pill badge rendered inline next to the title (e.g. "Recommended", "Beta"). */
  titleBadge?: ListBadge;
  subtitle?: Label | Data;
  leading?: ListLeadingSlot;
  trailing?: ListTrailingSlot;
  selected?: boolean;
};

export type ActionListItemProps = ListItemBaseProps & {
  kind: "action";
  onPress: MouseEventHandler<HTMLButtonElement>;
  disabled?: boolean;
  href?: never;
  external?: never;
};

export type LinkListItemProps = ListItemBaseProps & {
  kind: "link";
  href: string;
  external?: boolean;
  onPress?: never;
  disabled?: never;
};

export type StaticListItemProps = ListItemBaseProps & {
  kind: "static";
  onPress?: never;
  href?: never;
  external?: never;
  disabled?: never;
};

export type ListItemProps =
  | ActionListItemProps
  | LinkListItemProps
  | StaticListItemProps;

function resolveTitle(title: Label | Data | Command): string {
  return typeof title === "string" ? title : title.label;
}

function ChevronIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M7.5 4.75L12.75 10L7.5 15.25"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ExternalArrowIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M6.5 13.5L13.5 6.5M13.5 6.5H8M13.5 6.5V12"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CheckMarkIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path
        d="M2.5 6.25L4.85 8.6L9.5 3.6"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function renderTrailingDetail(detail: ListTrailingDetail) {
  switch (detail.kind) {
    case "badge":
      return (
        <span
          className="agua-list-badge"
          data-intent={detail.intent ?? "neutral"}
        >
          {detail.label}
        </span>
      );
    case "meta":
      return <span className="agua-list-meta">{detail.text}</span>;
  }
}

function renderTrailing(
  trailing: ListTrailingSlot | undefined,
  selected: boolean,
  external?: boolean,
) {
  if (!trailing && external) {
    return (
      <span className="agua-list-trailing" aria-hidden="true">
        <ExternalArrowIcon />
      </span>
    );
  }
  if (!trailing) return null;

  switch (trailing.kind) {
    case "chevron":
      return (
        <span className="agua-list-trailing" aria-hidden="true">
          <ChevronIcon />
        </span>
      );
    case "badge":
      return (
        <span className="agua-list-trailing">
          {renderTrailingDetail(trailing)}
          {external ? <ExternalArrowIcon /> : null}
        </span>
      );
    case "meta":
      return (
        <span className="agua-list-trailing">
          {renderTrailingDetail(trailing)}
          {external ? <ExternalArrowIcon /> : null}
        </span>
      );
    case "shortcut":
      return (
        <span className="agua-list-trailing" aria-hidden="true">
          <span className="agua-list-keys">
            {trailing.keys.map((key) => (
              <kbd key={key} className="agua-kbd">
                {key}
              </kbd>
            ))}
          </span>
        </span>
      );
    case "check": {
      const checked = trailing.checked ?? selected;
      return (
        <span className="agua-list-trailing">
          {trailing.detail ? renderTrailingDetail(trailing.detail) : null}
          <span
            className="agua-list-check"
            data-checked={checked ? "true" : "false"}
            data-intent={trailing.intent ?? "neutral"}
            aria-hidden="true"
          >
            {checked ? <CheckMarkIcon /> : null}
          </span>
        </span>
      );
    }
  }
}

function ListItemInner({
  title,
  titleBadge,
  subtitle,
  leading,
  trailing,
  selected,
  external,
}: {
  title: Label | Data | Command;
  titleBadge?: ListBadge | undefined;
  subtitle?: Label | Data | undefined;
  leading?: ListLeadingSlot | undefined;
  trailing?: ListTrailingSlot | undefined;
  selected: boolean;
  external?: boolean | undefined;
}) {
  return (
    <>
      {leading ? (
        <span className="agua-list-leading" aria-hidden="true">
          {leading.kind === "icon" ? leading.icon : leading.text.slice(0, 2).toUpperCase()}
        </span>
      ) : null}
      <span className="agua-list-content">
        {titleBadge ? (
          <span className="agua-list-title-row">
            <span className="agua-list-title">{resolveTitle(title)}</span>
            <span
              className="agua-list-title-badge"
              data-intent={titleBadge.intent ?? "neutral"}
            >
              {titleBadge.label}
            </span>
          </span>
        ) : (
          <span className="agua-list-title">{resolveTitle(title)}</span>
        )}
        {subtitle ? <span className="agua-list-subtitle">{subtitle}</span> : null}
      </span>
      {renderTrailing(trailing, selected, external)}
    </>
  );
}

export function ListItem(props: ListItemProps) {
  const insideList = useContext(InsideListContext);
  const { title, titleBadge, subtitle, leading, trailing, selected = false } = props;
  const isCheckTrailing = trailing?.kind === "check";
  const ariaPressed = isCheckTrailing ? (trailing.checked ?? selected) : undefined;

  const content =
    props.kind === "action" ? (
      <BaseButton
        type="button"
        className="agua-list-item"
        aria-pressed={ariaPressed}
        data-interactive="true"
        data-selected={selected ? "true" : "false"}
        disabled={props.disabled}
        onClick={props.onPress}
      >
        <ListItemInner
          title={title}
          titleBadge={titleBadge}
          subtitle={subtitle}
          leading={leading}
          trailing={trailing}
          selected={selected}
        />
      </BaseButton>
    ) : props.kind === "link" ? (
      <a
        className="agua-list-item"
        data-interactive="true"
        data-selected={selected ? "true" : "false"}
        href={props.href}
        target={props.external ? "_blank" : undefined}
        rel={props.external ? "noreferrer noopener" : undefined}
      >
        <ListItemInner
          title={title}
          titleBadge={titleBadge}
          subtitle={subtitle}
          leading={leading}
          trailing={trailing}
          selected={selected}
          external={props.external}
        />
      </a>
    ) : (
      <div
        className="agua-list-item"
        data-interactive="false"
        data-selected={selected ? "true" : "false"}
      >
        <ListItemInner
          title={title}
          titleBadge={titleBadge}
          subtitle={subtitle}
          leading={leading}
          trailing={trailing}
          selected={selected}
        />
      </div>
    );

  return insideList ? <li>{content}</li> : content;
}

export type ListProps = {
  surface?: AguaListSurface;
  "aria-label"?: Label;
  children: ReactNode;
};

export function List({ surface = "glass", "aria-label": ariaLabel, children }: ListProps) {
  return (
    <InsideListContext.Provider value={true}>
      <ul className="agua-list" data-surface={surface} aria-label={ariaLabel}>
        {children}
      </ul>
    </InsideListContext.Provider>
  );
}
