import React from "react";
import { Eye, Globe, Lock, Pencil } from "lucide-react";
import * as api from "../../api";
import { PlayfulSelect } from "../PlayfulSelect";
import { useLocale } from "../../context/useLocale";

type Props = {
  activeLink: api.DrawingLinkShareRow | null;
  linkPermission: "view" | "edit";
  handleUpdateLink: (permission?: "view" | "edit") => void | Promise<void>;
  handleRevokeLink: () => void | Promise<void>;
};

export const GeneralAccessSection: React.FC<Props> = ({
  activeLink,
  linkPermission,
  handleUpdateLink,
  handleRevokeLink,
}) => {
  const { t } = useLocale();
  return (
    <section className="border-t-2 border-slate-100 pt-4 dark:border-neutral-800">
      <h3 className="ui-field-label mb-2">{t("editor.share.generalAccess")}</h3>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-1 max-sm:basis-full">
          <PlayfulSelect
            ariaLabel={t("editor.share.linkAccess")}
            portal
            value={activeLink ? "anyone" : "restricted"}
            onChange={(value) => {
              if (value === "anyone") void handleUpdateLink();
              else void handleRevokeLink();
            }}
            options={[
              {
                label: t("editor.share.restricted"),
                value: "restricted",
                icon: <Lock size={14} />,
              },
              {
                label: t("editor.share.anyoneWithLink"),
                value: "anyone",
                icon: <Globe size={14} />,
              },
            ]}
            showCheck={false}
            className="max-sm:w-full"
          />
        </div>

        {activeLink && (
          <div className="flex shrink-0 items-center gap-2 animate-in fade-in duration-150 max-sm:ml-auto">
            <PlayfulSelect
              ariaLabel={t("editor.share.linkPermission")}
              portal
              value={linkPermission}
              onChange={(value) => handleUpdateLink(value as "view" | "edit")}
              options={[
                {
                  label: t("sidebar.viewer"),
                  value: "view",
                  icon: <Eye size={14} />,
                },
                {
                  label: t("sidebar.editor"),
                  value: "edit",
                  icon: <Pencil size={14} />,
                },
              ]}
              align="right"
            />
          </div>
        )}
      </div>
      {activeLink && (
        <p className="mt-2 text-xs text-slate-500 dark:text-neutral-400">
          {t("editor.share.linkDoesNotExpire")}
        </p>
      )}
    </section>
  );
};
