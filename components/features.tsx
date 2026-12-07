"use client";
import { createContext, useContext } from "react";

export type Features = { themeToggle: boolean };
const Ctx = createContext<Features>({ themeToggle: true });
export const FeaturesProvider = Ctx.Provider;
export const useFeatures = () => useContext(Ctx);
