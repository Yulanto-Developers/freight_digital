
import { db } from "@/lib/config";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();

        const email = body.email?.trim();
        const password = body.password;

        // Validate input
        if (!email || !password) {
            return NextResponse.json(
                {
                    status: false,
                    message: "Please enter email and password"
                },
                { status: 400 }
            );
        }

        // Check database
        const [checkLogin]: any = await db.query(
            "SELECT * FROM login_details WHERE username = ?",
            [email]
        );

        if (!checkLogin || checkLogin.length === 0) {
            return NextResponse.json(
                {
                    status: false,
                    message: "Invalid Email"
                },
                { status: 401 }
            );
        }

        // Verify password
        const verify_pass = await bcrypt.compare(
            password,
            checkLogin[0].password
        );

        if (!verify_pass) {
            return NextResponse.json(
                {
                    status: false,
                    message: "Invalid Password"
                },
                { status: 401 }
            );
        }

        // Check JWT secret
        const secret = process.env.MY_SECREAT_KEY;

        if (!secret) {
            console.error("JWT secret is missing");

            return NextResponse.json(
                {
                    status: false,
                    message: "Server configuration error"
                },
                { status: 500 }
            );
        }

        // Generate token
        const token = jwt.sign(
            {
                id: checkLogin[0].id,
                email: checkLogin[0].username,
                role: checkLogin[0].role
            },
            secret,
            { expiresIn: "1d" }
        );

        // Set cookie
        const response = NextResponse.json({
            status: true,
            message: "Login successful",
            role: checkLogin[0].role
        });

        response.cookies.set("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
            path: "/",
            maxAge: 60 * 60 * 24
        });

        return response;

    } catch (error) {
        console.error("Login API Error:", error);

        return NextResponse.json(
            {
                status: false,
                message: "Internal server error"
            },
            { status: 500 }
        );
    }
}
