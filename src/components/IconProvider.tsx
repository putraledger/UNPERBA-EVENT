"use client";

import React from "react";
import { IconContext } from "@phosphor-icons/react";

export default function IconProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <IconContext.Provider value={{ weight: "duotone" }}>
      {children}
    </IconContext.Provider>
  );
}
