/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as auth from "../auth.js";
import type * as authPlayground from "../authPlayground.js";
import type * as eventApproval from "../eventApproval.js";
import type * as eventBooking from "../eventBooking.js";
import type * as eventConstraints from "../eventConstraints.js";
import type * as eventInquiry from "../eventInquiry.js";
import type * as eventIntake from "../eventIntake.js";
import type * as eventLifecycle from "../eventLifecycle.js";
import type * as eventModel from "../eventModel.js";
import type * as eventResearch from "../eventResearch.js";
import type * as eventReservationPolicy from "../eventReservationPolicy.js";
import type * as eventStore from "../eventStore.js";
import type * as eventTransitions from "../eventTransitions.js";
import type * as eventValidation from "../eventValidation.js";
import type * as events from "../events.js";
import type * as users from "../users.js";
import type * as workspace from "../workspace.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  auth: typeof auth;
  authPlayground: typeof authPlayground;
  eventApproval: typeof eventApproval;
  eventBooking: typeof eventBooking;
  eventConstraints: typeof eventConstraints;
  eventInquiry: typeof eventInquiry;
  eventIntake: typeof eventIntake;
  eventLifecycle: typeof eventLifecycle;
  eventModel: typeof eventModel;
  eventResearch: typeof eventResearch;
  eventReservationPolicy: typeof eventReservationPolicy;
  eventStore: typeof eventStore;
  eventTransitions: typeof eventTransitions;
  eventValidation: typeof eventValidation;
  events: typeof events;
  users: typeof users;
  workspace: typeof workspace;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  auth: import("@convex-dev/auth/core/_generated/component.js").ComponentApi<"auth">;
  authPasskey: import("@convex-dev/auth/providers/passkey/_generated/component.js").ComponentApi<"authPasskey">;
  authUsername: import("@convex-dev/auth/username/_generated/component.js").ComponentApi<"authUsername">;
  agentmail: import("@agentmail/convex/_generated/component.js").ComponentApi<"agentmail">;
};
