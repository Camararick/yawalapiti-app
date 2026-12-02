import * as React from "react";
import { CalendarIcon } from "lucide-react";
import { ptBR } from "date-fns/locale";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

type DateInputProps = Omit<
  React.ComponentProps<"input">,
  "type" | "value" | "defaultValue" | "onChange" | "min" | "max"
> & {
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
};

function isoParaExibicao(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : "";
}

function formatarDigitacao(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

function exibicaoParaIso(value: string) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  if (!match) return null;

  const dia = Number(match[1]);
  const mes = Number(match[2]);
  const ano = Number(match[3]);
  const data = new Date(Date.UTC(ano, mes - 1, dia));
  if (
    data.getUTCFullYear() !== ano ||
    data.getUTCMonth() !== mes - 1 ||
    data.getUTCDate() !== dia
  ) {
    return null;
  }

  return `${match[3]}-${match[2]}-${match[1]}`;
}

const DateInput = React.forwardRef<HTMLInputElement, DateInputProps>(
  ({ className, value, onChange, min, max, required, onBlur, ...props }, forwardedRef) => {
    const [displayValue, setDisplayValue] = React.useState(() => isoParaExibicao(value));
    const [open, setOpen] = React.useState(false);
    const inputRef = React.useRef<HTMLInputElement | null>(null);

    function calendarDate(iso?: string) {
      if (!iso || !exibicaoParaIso(isoParaExibicao(iso))) return undefined;
      const [year, month, day] = iso.split("-").map(Number);
      const date = new Date(0);
      date.setFullYear(year, month - 1, day);
      date.setHours(12, 0, 0, 0);
      return date;
    }

    const selected = calendarDate(value);

    React.useEffect(() => {
      const display = isoParaExibicao(value);
      setDisplayValue(display);
      if (inputRef.current) validar(inputRef.current, display);
    }, [value]);

    function validar(input: HTMLInputElement, display: string) {
      if (!display) {
        input.setCustomValidity(required ? "Informe a data no formato dd/mm/aaaa." : "");
        return;
      }

      const iso = exibicaoParaIso(display);
      if (!iso) {
        input.setCustomValidity("Informe uma data válida no formato dd/mm/aaaa.");
      } else if (min && iso < min) {
        input.setCustomValidity(`A data deve ser igual ou posterior a ${isoParaExibicao(min)}.`);
      } else if (max && iso > max) {
        input.setCustomValidity(`A data deve ser igual ou anterior a ${isoParaExibicao(max)}.`);
      } else {
        input.setCustomValidity("");
      }
    }

    return (
      <Popover open={open} onOpenChange={setOpen}>
      <div className="relative inline-flex w-full min-w-0 max-w-full align-middle">
      <input
        ref={(input) => {
          inputRef.current = input;
          if (typeof forwardedRef === "function") forwardedRef(input);
          else if (forwardedRef) forwardedRef.current = input;
        }}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder="dd/mm/aaaa"
        maxLength={10}
        pattern="\d{2}/\d{2}/\d{4}"
        required={required}
        value={displayValue}
        onChange={(event) => {
          const display = formatarDigitacao(event.target.value);
          setDisplayValue(display);
          validar(event.target, display);
          const iso = exibicaoParaIso(display);
          if (iso) onChange(iso);
          else if (!display) onChange("");
        }}
        onBlur={(event) => {
          validar(event.currentTarget, displayValue);
          onBlur?.(event);
        }}
        {...props}
        className={cn(className, "w-full min-w-0 pr-11")}
      />
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={props.disabled || props.readOnly}
          aria-label="Selecionar data"
          title="Selecionar data"
          className="absolute bottom-1 right-1 h-7 w-7 text-muted-foreground"
        >
          <CalendarIcon />
        </Button>
      </PopoverTrigger>
      </div>
      <PopoverContent className="w-auto p-0 pointer-events-auto" align="end">
        <Calendar
          key={`${value}-${open}`}
          mode="single"
          locale={ptBR}
          captionLayout="dropdown"
          selected={selected}
          defaultMonth={selected ?? calendarDate(min)}
          startMonth={calendarDate(min) ?? new Date(1900, 0, 1)}
          endMonth={calendarDate(max) ?? new Date(2100, 11, 31)}
          disabled={(date) => {
            const iso = `${String(date.getFullYear()).padStart(4, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
            return Boolean((min && iso < min) || (max && iso > max));
          }}
          onSelect={(date) => {
            if (!date) return;
            const iso = `${String(date.getFullYear()).padStart(4, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
            const display = isoParaExibicao(iso);
            setDisplayValue(display);
            if (inputRef.current) validar(inputRef.current, display);
            onChange(iso);
            setOpen(false);
          }}
          autoFocus
          className="p-3 pointer-events-auto"
        />
      </PopoverContent>
      </Popover>
    );
  },
);

DateInput.displayName = "DateInput";

export { DateInput };