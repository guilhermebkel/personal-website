import type { ComponentProps } from "react";
import { Button as UiButton } from "@components/ui/button.tsx";
import { BUTTON_VARIANT_TO_CLASS, type ButtonVariant } from "@styles/ButtonClasses.ts";
import { ClassNameUtil } from "@/Utils/ClassNameUtil.ts";

type ButtonProps = Omit<ComponentProps<typeof UiButton>, "variant" | "size"> & { variant?: ButtonVariant };

const DEFAULT_BUTTON_TYPE = "button" as const;

export const Button = ({ className, variant = "primary", asChild = false, type, ...props }: ButtonProps) => {
  // Why: null turns off the library's own variant and size, so the app's variants (our tokens) are the only look.
  const variantClass = BUTTON_VARIANT_TO_CLASS[variant];
  const classes = ClassNameUtil.merge(variantClass, className);
  // Why: a button inside a form submits it unless it says otherwise; an asChild control is the child element (a link), which takes no type.
  const buttonType = asChild ? type : (type ?? DEFAULT_BUTTON_TYPE);
  return <UiButton variant={null} size={null} className={classes} asChild={asChild} type={buttonType} {...props} />;
};
