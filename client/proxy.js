import { NextResponse } from "next/server"


export function proxy(request) {
    if(!request.cookies.get("token-blackjack")) {
        return NextResponse.redirect(new URL("/login", request.url));
    }
}

export const config = {
    matcher: ["/", "/regras", "/salas/:path*"]
}