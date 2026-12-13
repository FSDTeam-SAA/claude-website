"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import Link from "next/link";
import { getSession, signIn, signOut } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import GoogleLoginButton from "@/components/modals/google-login-button";
import { useQueryClient } from "@tanstack/react-query";
import {
  isProfileComplete,
  UserProfileApiResponse,
} from "@/app/(website)/profile/_components/user-data-type";

const formSchema = z.object({
  email: z.string().email({
    message: "Please enter a valid email address.",
  }),
  password: z
    .string()
    .min(6, { message: "Password must be at least 6 characters long." }),
  rememberMe: z.boolean(),
});

const LoginForm = () => {
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const queryClient = useQueryClient();
  const [isResending, setIsResending] = useState(false);
  const [showResendVerification, setShowResendVerification] = useState(false);
  const searchParams = useSearchParams();

  const authError = searchParams.get("error");
  const authErrorMessage =
    authError === "GoogleTokenMissing"
      ? "Google sign-in could not be completed. Please try again."
      : authError === "GoogleBackendLoginFailed" || authError === "AccessDenied"
        ? "Google sign-in is temporarily unavailable. Please try again or sign in with your email and password."
        : authError
          ? "Sign-in could not be completed. Please try again."
          : null;

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: "",
      password: "",
      rememberMe: false,
    },
  });

  async function resendVerification() {
    if (!(await form.trigger(["email", "password"]))) return;
    setIsResending(true);
    try {
      const { email, password } = form.getValues();
      const response = await fetch(
        process.env.NEXT_PUBLIC_BACKEND_URL + "/auth/resend-verification",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        },
      );
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.message || "Could not send verification email.");
      toast.success(result.message);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not send verification email.",
      );
    } finally {
      setIsResending(false);
    }
  }

  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      setIsLoading(true);

      const result = await signIn("credentials", {
        email: values.email,
        password: values.password,
        redirect: false,
      });

      if (result?.error) {
        throw new Error(result.error);
      }

      const currentSession = await getSession();
      if (currentSession?.user?.isEmailVerified === false) {
        await signOut({ redirect: false });
        setShowResendVerification(true);
        toast.error("Please verify your email before signing in.");
        return;
      }

      const token = currentSession?.user?.accessToken;
      if (!token) {
        throw new Error("Unable to verify your profile. Please try again.");
      }

      const profileResponse = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/user/profile`,
        {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        },
      );
      const profileData =
        (await profileResponse.json()) as UserProfileApiResponse;
      if (!profileResponse.ok || !profileData?.success) {
        throw new Error(
          profileData?.message || "Unable to verify your profile.",
        );
      }

      queryClient.setQueryData(["user-profile"], profileData);
      const requiresProfileCompletion =
        currentSession.user.role === "player" ||
        currentSession.user.role === "gk";
      const destination =
        requiresProfileCompletion && !isProfileComplete(profileData.data.user)
          ? "/profile"
          : "/";

      toast.success("Login successful!");
      router.replace(destination);
      router.refresh();
    } catch (error) {
      console.error("Login failed:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Login failed. Please try again.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  // const isLogedIn = session?.status === "unauthenticated" ? false : true;
  // const googleContext = isLogedIn === true ? "login" : "signup"

  // console.log(googleContext)

  return (
    <div className="pr-2 md:pr-20 2xl:pr-32">
      <div className="w-full md:w-[570px] bg-white rounded-[16px] border-[2px] border-[#E7E7E7] shadow-[0px_0px_32px_0px_#0000001F] p-4 md:p-6 lg:p-8">
        {authErrorMessage && (
          <p role="alert" className="mb-4 text-sm text-red-600">
            {authErrorMessage}
          </p>
        )}
        <div className="w-full flex items-center justify-center pb-4">
          <Link href="/">
            <Image
              src="/assets/images/logo.jpg"
              alt="auth logo"
              width={500}
              height={500}
              className="w-[290px] h-[80px] object-cover"
            />
          </Link>
        </div>

        <h3 className="text-2xl md:text-[32px] lg:text-[40px] font-normal text-[#131313] text-center leading-[120%]">
          Welcome Back!
        </h3>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-4 pt-5 md:pt-6 lg:pt-8"
          >
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-base font-medium leading-[150%] text-[#424242]">
                    Email <sup className="text-[#8C311E]">*</sup>
                  </FormLabel>
                  <FormControl>
                    <Input
                      className="w-full h-[48px] text-base font-medium leading-[120%] text-black rounded-[8px] outline-none p-4 border border-[#6C6C6C] placeholder:text-[#929292]"
                      placeholder="Enter your email address..."
                      {...field}
                    />
                  </FormControl>
                  <FormMessage className="text-red-500" />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-base font-medium leading-[150%] text-[#424242]">
                    Password <sup className="text-[#8C311E]">*</sup>
                  </FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Input
                        type={showPassword ? "text" : "password"}
                        className="w-full h-[48px] text-base font-medium leading-[120%] text-black rounded-[8px] outline-none p-4 border border-[#6C6C6C] placeholder:text-[#929292]"
                        placeholder="Enter password..."
                        {...field}
                      />
                      <button
                        type="button"
                        className="absolute top-3.5 right-4"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? (
                          <Eye className="h-5 w-5 text-gray-500" />
                        ) : (
                          <EyeOff className="h-5 w-5 text-gray-500" />
                        )}
                      </button>
                    </div>
                  </FormControl>
                  <FormMessage className="text-red-500" />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="rememberMe"
              render={({ field }) => (
                <div className="w-full flex items-center justify-between">
                  <FormItem className="flex items-center gap-[10px]">
                    <FormControl className="mt-1">
                      <Checkbox
                        id="rememberMe"
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        className="data-[state=checked]:bg-primary data-[state=checked]:text-white border-primary"
                      />
                    </FormControl>
                    <Label
                      className="text-sm font-medium text-[#2A2A2A] leading-[120%]"
                      htmlFor="rememberMe"
                    >
                      Remember Me
                    </Label>
                    <FormMessage className="text-red-500" />
                  </FormItem>
                  <Link
                    className="text-sm font-medium text-[#8C311ECC]/80 cursor-pointer leading-[120%] hover:underline"
                    href="/forgot-password"
                  >
                    Forgot Password?
                  </Link>
                </div>
              )}
            />

            <div className="pt-2">
              <Button
                disabled={isLoading}
                className={`text-base font-medium text-white cursor-pointer leading-[120%] rounded-[8px] py-4 w-full h-[51px] ${
                  isLoading ? "opacity-50 cursor-not-allowed" : "bg-primary"
                }`}
                type="submit"
              >
                {isLoading ? "Signing In..." : "Sign In"}
              </Button>
            </div>

            {showResendVerification && (
              <Button
                type="button"
                variant="link"
                disabled={isResending || isLoading}
                onClick={resendVerification}
                className="w-full"
              >
                {isResending ? "Sending..." : "Resend verification email"}
              </Button>
            )}

            <div className="w-full flex items-center gap-2">
              <span className="hidden md:block w-1/3 border-b border-[#6C6C6C]" />
              <span className="w-full md:w-1/3 text-base md:text-lg font-normal text-[#424242] leading-[120%] text-center">
                OR
              </span>
              <span className="hidden md:block w-1/3 border-b border-[#6C6C6C]" />
            </div>

            <div className="pb-4">
              <GoogleLoginButton context="login" />
            </div>

            <div>
              <p className="text-sm font-normal leading-[150%] text-[#616161] text-center">
                Don&apos;t have an account?{" "}
                <Link href="/sign-up" className="text-primary hover:underline">
                  Register Here
                </Link>
              </p>
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
};

export default LoginForm;

// old code

// "use client";

// import { zodResolver } from "@hookform/resolvers/zod";
// import { useForm } from "react-hook-form";
// import { z } from "zod";
// import Image from 'next/image'

// import { Button } from "@/components/ui/button";
// import {
//   Form,
//   FormControl,
//   FormField,
//   FormItem,
//   FormLabel,
//   FormMessage,
// } from "@/components/ui/form";
// import { Input } from "@/components/ui/input";
// import { Eye, EyeOff } from "lucide-react";
// import { useState } from "react";
// import { Checkbox } from "@/components/ui/checkbox";
// import { Label } from "@/components/ui/label";
// import Link from "next/link";
// import { signIn } from "next-auth/react";
// import { useRouter } from "next/navigation";
// import { toast } from "sonner";

// const formSchema = z.object({
//   email: z.string().email({
//     message: "Please enter a valid email address.",
//   }),
//   password: z
//     .string()
//     .min(6, { message: "Password must be at least 6 characters long." }),
//   rememberMe: z.boolean(),
// });

// const LoginForm = () => {
//   const [showPassword, setShowPassword] = useState(false);
//   const router = useRouter();
//   const [isLoading, setIsLoading] = useState(false);
//   const form = useForm<z.infer<typeof formSchema>>({
//     resolver: zodResolver(formSchema),
//     defaultValues: {
//       email: "",
//       password: "",
//       rememberMe: false,
//     },
//   });

//   // 2. Define a submit handler.
//   async function onSubmit(values: z.infer<typeof formSchema>) {
//     try {
//       setIsLoading(true);

//       const res = await signIn("credentials", {
//         email: values?.email,
//         password: values?.password,
//         redirect: false,
//       });

//       if (res?.error) {
//         throw new Error(res.error);
//       }

//       toast.success("Login successful!");
//       router.push("/");
//     } catch (error) {
//       console.error("Login failed:", error);
//       toast.error("Login failed. Please try again.");
//     } finally {
//       setIsLoading(false);
//     }
//   }
//   return (
//     <div>
//       <div className="w-full md:w-[570px] bg-white rounded-[16px] border-[2px] border-[#E7E7E7] shadow-[0px_0px_32px_0px_#0000001F] p-8">
//         <div className="w-full flex items-center justify-center pb-4">
//           <Link href="/">
//           <Image src="/assets/images/auth-logo.png" alt="auth logo" width={500} height={500} className="w-[290px] h-[80px] object-contain"/>
//           </Link>
//         </div>

//         <h3 className="text-2xl md:text-[32px] lg:text-[40px] font-normal text-[#131313] text-center leading-[120%] ">
//           Welcome Back!
//         </h3>
//         {/* <p className="text-basefont-normal text-[#616161] leading-[150%] text-center pt-2">
//           Enter to get unlimited data & information
//         </p> */}
//         <Form {...form}>
//           <form
//             onSubmit={form.handleSubmit(onSubmit)}
//             className="space-y-4 pt-5 md:pt- lg:pt-8"
//           >
//             <FormField
//               control={form.control}
//               name="email"
//               render={({ field }) => (
//                 <FormItem>
//                   <FormLabel className="text-base font-medium leading-[150%] text-[#424242]">
//                     Email <sup className="text-[#8C311E]">*</sup>
//                   </FormLabel>
//                   <FormControl>
//                     <Input
//                       className="w-full h-[48px] text-base font-medium leading-[120%] text-black rounded-[8px] outline-none p-4 border border-[#6C6C6C] placeholder:text-[#929292]"
//                       placeholder="Enter your email address..."
//                       {...field}
//                     />
//                   </FormControl>
//                   <FormMessage className="text-red-500" />
//                 </FormItem>
//               )}
//             />
//             <FormField
//               control={form.control}
//               name="password"
//               render={({ field }) => (
//                 <FormItem>
//                     <FormLabel className="text-base font-medium leading-[150%] text-[#424242]">
//                     Password <sup className="text-[#8C311E]">*</sup>
//                   </FormLabel>
//                   <FormControl>
//                     <div className="relative">
//                       <Input
//                         type={showPassword ? "text" : "password"}
//                         className="w-full h-[48px] text-base font-medium leading-[120%] text-black rounded-[8px] outline-none p-4 border border-[#6C6C6C] placeholder:text-[#929292]"
//                         placeholder="Enter password..."
//                         {...field}
//                       />
//                       <button
//                         type="button"
//                         className="absolute top-3.5 right-4"
//                       >
//                         {showPassword ? (
//                           <Eye onClick={() => setShowPassword(!showPassword)} />
//                         ) : (
//                           <EyeOff
//                             onClick={() => setShowPassword(!showPassword)}
//                           />
//                         )}
//                       </button>
//                     </div>
//                   </FormControl>
//                   <FormMessage className="text-red-500" />
//                 </FormItem>
//               )}
//             />

//             <FormField
//               control={form.control}
//               name="rememberMe"
//               render={({ field }) => (
//                 <div className="w-full flex items-center justify-between">
//                   <FormItem className="flex items-center gap-[10px]">
//                     <FormControl className="mt-1">
//                       <Checkbox
//                         id="rememberMe"
//                         checked={field.value}
//                         onCheckedChange={field.onChange}
//                         className="data-[state=checked]:bg-primary data-[state=checked]:text-white border-primary"
//                       />
//                     </FormControl>
//                     <Label
//                       className="text-sm font-medium text-[#2A2A2A] leading-[120%]"
//                       htmlFor="rememberMe"
//                     >
//                       Remember Me
//                     </Label>
//                     <FormMessage className="text-red-500" />
//                   </FormItem>
//                   <Link
//                     className="text-sm font-medium text-[#8C311ECC]/80 cursor-pointer leading-[120%] hover:underline"
//                     href="/forgot-password"
//                   >
//                     Forgot Password?
//                   </Link>
//                 </div>
//               )}
//             />
//             <div className="pt-2">
//               <Button
//                 disabled={isLoading}
//                 className={`text-base font-medium text-white cursor-pointer leading-[120%] rounded-[8px] py-4 w-full h-[51px] ${
//                   isLoading ? "opacity-50 cursor-not-allowed" : "bg-primary"
//                 }`}
//                 type="submit"
//               >
//                 {isLoading ? "Sign In ..." : "Sign In"}
//               </Button>
//             </div>
//             <div className="w-full flex items-center gap-2">
//               <span className="w-1/3 border-b border-[#6C6C6C]"/>
//               <span className="w-1/3 text-base md:text-lg font-normal text-[#424242] leading-[120%] text-center">Or Sign Up with</span>
//               <span className="w-1/3 border-b border-[#6C6C6C]"/>
//             </div>
//             <div>

//               <p className="text-sm font-normal leading-[150%] text-[#616161] text-center">Don’t have an account? <Link href="/sign-up" className="text-primary hover:underline">Register Here</Link></p>
//               </div>
//           </form>
//         </Form>
//       </div>
//     </div>
//   );
// };

// export default LoginForm;
