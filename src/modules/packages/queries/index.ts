// Package queries - atomized and focused
export { getClientPackagesBase } from "./get-client-packages-base";
export { getActivePackage } from "./get-active-package";
export { getPackagePaymentsSummary } from "./get-package-payments-summary";
export { getPackageSessionsSummary } from "./get-package-sessions-summary";

// Legacy query (backward compatibility)
export { getClientPackages } from "./get-client-packages";
