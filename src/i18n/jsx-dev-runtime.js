import * as React from "react/jsx-dev-runtime";
import { spoken } from "./jsx-runtime";

export const Fragment = React.Fragment;
export const jsxDEV = (type, props, ...rest) => React.jsxDEV(type, spoken(type, props), ...rest);
