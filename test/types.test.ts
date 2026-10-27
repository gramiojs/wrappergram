import { describe, it, expectTypeOf } from "bun:test";
import { Telegram, TelegramError } from "../src/index.ts";
import type {
	Middleware,
	MiddlewareContext,
	MaybeSuppressedReturn,
	MaybeSuppressedParams,
	RequestOptions,
	Suppress,
	SuppressedAPIMethods,
} from "../src/types.ts";
import type {
	APIMethodParams,
	TelegramMessage,
	TelegramUser,
} from "@gramio/types";

const t = new Telegram("tok");

describe("Telegram class types", () => {
	it("token is string", () => {
		expectTypeOf(t.token).toBeString();
	});

	it("options has baseURL as string", () => {
		expectTypeOf(t.options.baseURL).toBeString();
	});

	it("api is SuppressedAPIMethods", () => {
		expectTypeOf(t.api).toEqualTypeOf<SuppressedAPIMethods>();
	});
});

describe("api return types", () => {
	it("sendMessage returns Promise<TelegramMessage>", () => {
		expectTypeOf(() =>
			t.api.sendMessage({ chat_id: 1, text: "hi" }),
		).returns.resolves.toEqualTypeOf<TelegramMessage>();
	});

	it("getMe returns Promise<TelegramUser>", () => {
		expectTypeOf(() =>
			t.api.getMe(),
		).returns.resolves.toEqualTypeOf<TelegramUser>();
	});

	it("deleteMessage returns Promise<true>", () => {
		expectTypeOf(() =>
			t.api.deleteMessage({ chat_id: 1, message_id: 1 }),
		).returns.resolves.toEqualTypeOf<true>();
	});

	it("exposes the strict Bot API 10.3 parameter line", () => {
		const checkParams = () => {
			t.api.sendMessage({
				chat_id: 1,
				text: "ephemeral",
				ephemeral_message_parameters: {
					receiver_user_id: 2,
					callback_query_id: "query",
					replace_callback_query_message: true,
				},
			});
			t.api.sendRichMessageDraft({
				chat_id: 1,
				draft_id: 3,
				rich_message: { markdown: "thinking" },
				can_stop: true,
				keep_on_stop: true,
			});

			// @ts-expect-error Bot API 10.3 removed the legacy top-level alias
			t.api.sendMessage({ chat_id: 1, text: "legacy", receiver_user_id: 2 });
		};
		expectTypeOf(checkParams).returns.toBeVoid();
	});
});

describe("suppress types", () => {
	it("suppress: true returns TelegramError | Result", () => {
		expectTypeOf(() =>
			t.api.sendMessage({ suppress: true, chat_id: 1, text: "hi" }),
		).returns.resolves.toEqualTypeOf<
			TelegramError<"sendMessage"> | TelegramMessage
		>();
	});

	it("suppress: undefined returns just Result", () => {
		expectTypeOf(() =>
			t.api.sendMessage({ suppress: undefined, chat_id: 1, text: "hi" }),
		).returns.resolves.toEqualTypeOf<TelegramMessage>();
	});

	it("no suppress returns just Result", () => {
		expectTypeOf(() =>
			t.api.sendMessage({ chat_id: 1, text: "hi" }),
		).returns.resolves.toEqualTypeOf<TelegramMessage>();
	});

	it("getMe with suppress returns TelegramError | TelegramUser", () => {
		expectTypeOf(() =>
			t.api.getMe({ suppress: true }),
		).returns.resolves.toEqualTypeOf<TelegramError<"getMe"> | TelegramUser>();
	});
});

describe("MaybeSuppressedReturn", () => {
	it("true returns union", () => {
		expectTypeOf<MaybeSuppressedReturn<"sendMessage", true>>().toEqualTypeOf<
			TelegramError<"sendMessage"> | TelegramMessage
		>();
	});

	it("undefined returns just Result", () => {
		expectTypeOf<
			MaybeSuppressedReturn<"sendMessage", undefined>
		>().toEqualTypeOf<TelegramMessage>();
	});

	it("false returns just Result", () => {
		expectTypeOf<
			MaybeSuppressedReturn<"sendMessage", false>
		>().toEqualTypeOf<TelegramMessage>();
	});
});

describe("MaybeSuppressedParams", () => {
	it("includes suppress field", () => {
		expectTypeOf<MaybeSuppressedParams<"sendMessage", true>>().toExtend<{
			suppress?: true;
		}>();
	});

	it("includes API params", () => {
		expectTypeOf<MaybeSuppressedParams<"sendMessage">>().toExtend<
			APIMethodParams<"sendMessage">
		>();
	});
});

describe("Suppress", () => {
	it("default has optional suppress", () => {
		expectTypeOf<Suppress>().toEqualTypeOf<{ suppress?: undefined }>();
	});

	it("true has suppress true", () => {
		expectTypeOf<Suppress<true>>().toEqualTypeOf<{ suppress?: true }>();
	});
});

describe("RequestOptions (second argument)", () => {
	it("is Omit<RequestInit, 'method' | 'body'>", () => {
		expectTypeOf<RequestOptions>().toExtend<{
			signal?: AbortSignal | null;
			headers?: HeadersInit;
		}>();
	});

	it("does not include method or body", () => {
		expectTypeOf<RequestOptions>().not.toExtend<{ method: string }>();
		expectTypeOf<RequestOptions>().not.toExtend<{ body: BodyInit }>();
	});

	it("api method accepts second argument", () => {
		// Should compile without error
		expectTypeOf(t.api.sendMessage).toBeFunction();
		expectTypeOf(() =>
			t.api.sendMessage(
				{ chat_id: 1, text: "hi" },
				{ signal: AbortSignal.timeout(5000) },
			),
		).returns.resolves.toEqualTypeOf<TelegramMessage>();
	});
});

describe("Middleware types", () => {
	it("Middleware is a function", () => {
		expectTypeOf<Middleware>().toBeFunction();
	});

	it("Middleware accepts context and next", () => {
		expectTypeOf<Middleware>().parameters.toEqualTypeOf<
			[MiddlewareContext, () => Promise<unknown>]
		>();
	});

	it("Middleware returns Promise<unknown>", () => {
		expectTypeOf<Middleware>().returns.toEqualTypeOf<Promise<unknown>>();
	});
});

describe("MiddlewareContext", () => {
	it("has method and params fields", () => {
		expectTypeOf<MiddlewareContext>().toExtend<{
			method: string;
			params: unknown;
		}>();
	});

	it("has optional formData", () => {
		expectTypeOf<MiddlewareContext>().toExtend<{
			formData?: FormData;
		}>();
	});
});

describe("TelegramError types", () => {
	it("extends Error", () => {
		expectTypeOf<TelegramError<"sendMessage">>().toExtend<Error>();
	});

	it("has method field matching generic", () => {
		expectTypeOf<TelegramError<"sendMessage">>().toExtend<{
			method: "sendMessage";
		}>();
	});

	it("has code as number", () => {
		expectTypeOf<TelegramError<"sendMessage">>().toExtend<{
			code: number;
		}>();
	});

	it("has message as string", () => {
		expectTypeOf<TelegramError<"sendMessage">>().toExtend<{
			message: string;
		}>();
	});
});

describe("TelegramOptions types", () => {
	it("constructor accepts options with middlewares", () => {
		const mw: Middleware = async (_ctx, next) => next();
		// Should compile
		const _t = new Telegram("tok", {
			baseURL: "http://localhost/bot",
			fetchOptions: { headers: { "X-Custom": "yes" } },
			middlewares: [mw],
		});
		expectTypeOf(_t).toEqualTypeOf<Telegram>();
	});
});
