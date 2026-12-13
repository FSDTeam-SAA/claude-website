"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Input } from "@/components/ui/input";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useSession } from "next-auth/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { format } from "date-fns";
import { Calendar } from "@/components/ui/calendar";

import { CalendarIcon, X } from "lucide-react";

import {
  isProfileComplete,
  User,
  UserProfileApiResponse,
} from "./user-data-type";
import { useEffect } from "react";
import { parseCookies } from "nookies";
import { useRouter } from "next/navigation";

const socialMediaNameEnum = z.enum([
  "Facebook",
  "Instagram",
  "Twitter",
  "YouTube",
  "TikTok",
]);

const RequiredMark = () => (
  <span className="ml-1 text-red-500" aria-hidden="true">
    *
  </span>
);

const formSchema = z
  .object({
    firstName: z.string().min(2, {
      message: "First Name must be at least 2 characters.",
    }),
    lastName: z.string().min(2, {
      message: "Last Name must be at least 2 characters.",
    }),
    schoolName: z.string().optional(),
    // phoneCode: z.string().min(1),
    // phone: z.string().min(6),
    phoneCode: z.string().optional(),
    phone: z.string().optional(),
    jerseyNumber: z.string().min(1, {
      message: "Jersey Number must be at least 1 number.",
    }),
    email: z.string().min(2, {
      message: "Email must be at least 2 characters.",
    }),
    hight: z.string().min(2, {
      message: "Hight must be at least 2 characters.",
    }),
    weight: z.string().min(2, {
      message: "Weight must be at least 2 characters.",
    }),
    agent: z.string().optional(),
    socialMedia: z
      .array(
        z.object({
          name: socialMediaNameEnum.optional(),
          url: z.string().url().optional(),
        }),
      )
      .optional(),

    citizenship: z.string().trim().min(2, {
      message: "citizenship must be at least 2 characters.",
    }),
    nationality: z.string().trim().min(2, {
      message: "nationality must be at least 2 characters.",
    }),
    currentClub: z.string().trim().min(2, {
      message: "Current Club must be at least 2 characters.",
    }),
    // dob: z.string().min(1, { message: "Age must be at least 1" }),
    dob: z
      .date()
      .nullable()
      .refine((val) => val !== null, {
        message: "Date of Birth is required",
      }),

    birthdayPlace: z.string().min(2, {
      message: "Place Of Birth must be at least 2 characters.",
    }),
    gender: z.string().min(1, {
      message: "Gender is required.",
    }),
    league: z.string().min(1, {
      message: "League is required.",
    }),
    category: z.string().min(1, {
      message: "Category is required.",
    }),
    foot: z.string().optional(),

    position: z
      .array(z.string())
      .min(1, "Select at least one position")
      .max(2, "Maximum 2 positions"),
    inSchoolOrCollege: z
      .enum(["yes", "no"], {
        message: "Please select if you are in school/college.",
      })
      .optional(),
    institute: z.string().optional(),
    gpa: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    // ✅ Institute required if yes
    if (data.inSchoolOrCollege === "yes") {
      if (!data.institute) {
        ctx.addIssue({
          path: ["institute"],
          message: "Please select institute",
          code: z.ZodIssueCode.custom,
        });
      }
    }

    // ✅ GPA required for High School & College
    if (
      data.inSchoolOrCollege === "yes" &&
      ["high school", "college / university"].includes(data.institute ?? "")
    ) {
      if (!data.gpa || data.gpa.trim().length === 0) {
        ctx.addIssue({
          path: ["gpa"],
          message: "GPA is required",
          code: z.ZodIssueCode.custom,
        });
      }
    }
  });

// .refine((data) => {
//     if (data.inSchoolOrCollege === "yes") {
//         if (!data.institute || data.institute.trim().length < 2) return false;

//         // GPA required for High School OR College / University
//         if (
//             data.institute === "high school" ||
//             data.institute === "college / university"
//         ) {
//             if (!data.gpa || data.gpa.trim().length === 0) return false;
//         }
//     }
//     return true;
// }, {
//     message: "GPA required for High School and College / University",
//     path: ["gpa"],
// })

interface PersonalInformationFormProps {
  user?: User;
  onProfileUpdateAttempt: () => boolean;
}

const COOKIE_NAME = "googtrans";

// const PersonalInformationForm = () => {
const PersonalInformationForm: React.FC<PersonalInformationFormProps> = ({
  user,
  onProfileUpdateAttempt,
}) => {
  const session = useSession();
  const router = useRouter();
  const token = (session?.data?.user as { accessToken: string })?.accessToken;
  const queryClient = useQueryClient();

  const cookie = parseCookies()[COOKIE_NAME];
  const lang = cookie?.split("/")?.[2] || "en";

  const POSITIONS = [
    { label: "GK", value: "gk" },
    { label: "RB", value: "rb" },
    { label: "LB", value: "lb" },
    { label: "CBL", value: "cbl" },
    { label: "CBR", value: "cbr" },
    { label: "CM", value: "cm" },
    { label: "AML", value: "aml" },
    { label: "AMR", value: "amr" },
    { label: "RW", value: "rw" },
    { label: "LW", value: "lw" },
    { label: "10", value: "10" },
    { label: "Striker", value: "striker" },
  ];

  const SOCIAL_MEDIA_OPTIONS = [
    "Facebook",
    "Instagram",
    "Twitter",
    "YouTube",
    "TikTok",
  ] as const;

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      firstName: user?.firstName || "",
      lastName: user?.lastName || "",
      jerseyNumber: user?.jerseyNumber || "",
      email: user?.email || "",
      // phone: user?.phone || "",
      // phone: `${defaultCountryCode} ${defaultNumber}`.trim(),
      phoneCode: user?.phoneCode || "+880",
      phone: user?.phone || "",
      gender: user?.gender || "",
      hight: user?.hight || "",
      weight: user?.weight || "",
      agent: user?.agent || "",
      schoolName: user?.schoolName || "",
      socialMedia: user?.socialMedia
        ? user.socialMedia.map((item) => ({
            name: item.name as
              | "Facebook"
              | "Instagram"
              | "Twitter"
              | "YouTube"
              | "TikTok",
            url: item.url,
          }))
        : [],
      citizenship: user?.citizenship?.trim() || "",
      nationality: user?.nationality?.trim() || "",
      currentClub: user?.currentClub?.trim() || "",
      league: user?.league || "",
      category: user?.category || "",
      foot: user?.foot || "",
      position: user?.position || [],
      birthdayPlace: user?.birthdayPlace || "",
      dob: user?.dob ? new Date(user.dob) : null,
      // dob: user?.dob || "",
      inSchoolOrCollege:
        user?.inSchoolOrCollege === true
          ? "yes"
          : user?.inSchoolOrCollege === false
            ? "no"
            : undefined,
      institute: user?.institute || "",
      gpa: user?.gpa || "",
    },
  });

  const inSchoolOrCollege = form.watch("inSchoolOrCollege");

  // Google Translate rewrites text nodes inside the form. Letting Next.js
  // client-side navigation unmount that rewritten tree can throw a DOM
  // removeChild error. Use a normal document navigation for links while this
  // translated form is mounted so the browser disposes of the tree safely.
  useEffect(() => {
    const handleTranslatedNavigation = (event: MouseEvent) => {
      const translationCookie = document.cookie
        .split("; ")
        .find((cookie) => cookie.startsWith("googtrans="));
      const language = translationCookie?.split("/").pop();

      if (!language || language === "en") return;

      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const link = (event.target as Element | null)?.closest("a[href]");
      if (!(link instanceof HTMLAnchorElement)) return;
      if (link.target && link.target !== "_self") return;
      if (link.hasAttribute("download")) return;

      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (
        url.pathname === window.location.pathname &&
        url.search === window.location.search
      ) {
        return;
      }

      event.preventDefault();
      event.stopImmediatePropagation();
      window.location.assign(url.href);
    };

    document.addEventListener("click", handleTranslatedNavigation, true);
    return () =>
      document.removeEventListener("click", handleTranslatedNavigation, true);
  }, []);

  const { mutate, isPending } = useMutation({
    mutationKey: ["update-profile"],
    mutationFn: async (values: z.infer<typeof formSchema>) => {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/user/profile`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(values),
        },
      );
      return res.json();
    },
    onSuccess: async (data) => {
      if (!data?.success) {
        toast.error(data?.message || "Something went wrong");
        return;
      }
      toast.success(data?.message || "Profile updated successfully");
      await queryClient.invalidateQueries({ queryKey: ["user-profile"] });
      const updatedUser = data?.data?.user ?? data?.data;
      const latestProfile = queryClient.getQueryData<UserProfileApiResponse>([
        "user-profile",
      ])?.data?.user;
      const completedUser = isProfileComplete(updatedUser)
        ? updatedUser
        : latestProfile;
      if (isProfileComplete(completedUser)) {
        queryClient.setQueryData<UserProfileApiResponse>(
          ["user-profile"],
          (current) =>
            current
              ? {
                  ...current,
                  data: {
                    ...current.data,
                    user: { ...current.data.user, ...completedUser },
                  },
                }
              : current,
        );
        router.replace("/");
      }
    },
    onError: () => toast.error("Update failed"),
  });

  // 2. Define a submit handler.
  function onSubmit(values: z.infer<typeof formSchema>) {
    if (!onProfileUpdateAttempt()) return;

    // console.log(values)

    // mutate(values)

    const cleanedValues = {
      ...values,
      citizenship: values.citizenship?.trim(),
      nationality: values.nationality?.trim(),
      currentClub: values.currentClub?.trim(),
      // age: Number(values.dob),
    };

    mutate(cleanedValues);
  }

  return (
    <div>
      <div className="pt-6">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="firstName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-normal leading-[150%] text-[#131313]">
                      First Name<RequiredMark />
                    </FormLabel>
                    <FormControl>
                      <Input
                        className="w-full h-[47px] border border-[#645949] rounded-[8px] text-[#131313] placeholder:text-[#929292] text-sm font-normal leading-[150%]"
                        placeholder="Enter your first name"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-red-500" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="lastName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-normal leading-[150%] text-[#131313]">
                      Last Name<RequiredMark />
                    </FormLabel>
                    <FormControl>
                      <Input
                        className="w-full h-[47px] border border-[#645949] rounded-[8px] text-[#131313] placeholder:text-[#929292] text-sm font-normal leading-[150%]"
                        placeholder="Enter your last name"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-red-500" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="gender"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-normal leading-[150%] text-[#131313]">
                      Gender (boy - girl)<RequiredMark />
                    </FormLabel>
                    <FormControl>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                      >
                        <SelectTrigger className="w-full h-[48px] py-2 px-3 rounded-[8px] border border-[#645949] text-base font-medium leading-[120%] text-[#131313]">
                          <SelectValue placeholder="Select Gender" />
                        </SelectTrigger>
                        <SelectContent
                          className="notranslate bg-white border-none"
                          translate="no"
                        >
                          <SelectItem className="cursor-pointer" value="male">
                            Male
                          </SelectItem>
                          <SelectItem className="cursor-pointer" value="female">
                            Female
                          </SelectItem>
                          {/* <SelectItem value="other">Other</SelectItem> */}
                        </SelectContent>
                      </Select>
                    </FormControl>
                    <FormMessage className="text-red-500" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="nationality"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-normal leading-[150%] text-[#131313]">
                      Nationality<RequiredMark />
                    </FormLabel>
                    <FormControl>
                      <Input
                        className="w-full h-[47px] border border-[#645949] rounded-[8px] text-[#131313] placeholder:text-[#929292] text-sm font-normal leading-[150%]"
                        placeholder="Enter Nationality"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-red-500" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="jerseyNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-normal leading-[150%] text-[#131313]">
                      Jersey Number<RequiredMark />
                    </FormLabel>
                    <FormControl>
                      <Input
                        className="w-full h-[47px] border border-[#645949] rounded-[8px] text-[#131313] placeholder:text-[#929292] text-sm font-normal leading-[150%]"
                        placeholder="Enter Jersey Number"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-red-500" />
                  </FormItem>
                )}
              />

              {/* Phone Number */}
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone Number</FormLabel>
                    <div className="flex gap-2">
                      <FormField
                        control={form.control}
                        name="phoneCode"
                        render={({ field: codeField }) => (
                          <FormControl>
                            <Select
                              value={codeField.value}
                              onValueChange={codeField.onChange}
                            >
                              <SelectTrigger className="w-[110px] h-[47px] border border-[#645949] rounded-[8px]">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent
                                className="notranslate h-[250px] md:h-[300px] overflow-auto bg-white border-none"
                                translate="no"
                              >
                                {/* North America */}
                                <SelectItem value="+1">🇺🇸 +1</SelectItem>
                                {/* <SelectItem value="+1">🇨🇦 +1</SelectItem> */}

                                {/* <SelectItem value="+1">🇺🇸/🇨🇦 +1</SelectItem> */}

                                {/* Europe */}
                                <SelectItem value="+44">🇬🇧 +44</SelectItem>
                                <SelectItem value="+33">🇫🇷 +33</SelectItem>
                                <SelectItem value="+49">🇩🇪 +49</SelectItem>
                                <SelectItem value="+39">🇮🇹 +39</SelectItem>
                                <SelectItem value="+34">🇪🇸 +34</SelectItem>
                                <SelectItem value="+31">🇳🇱 +31</SelectItem>
                                <SelectItem value="+46">🇸🇪 +46</SelectItem>
                                <SelectItem value="+41">🇨🇭 +41</SelectItem>
                                <SelectItem value="+48">🇵🇱 +48</SelectItem>
                                <SelectItem value="+351">🇵🇹 +351</SelectItem>

                                {/* Asia */}
                                <SelectItem value="+880">🇧🇩 +880</SelectItem>
                                <SelectItem value="+91">🇮🇳 +91</SelectItem>
                                <SelectItem value="+92">🇵🇰 +92</SelectItem>
                                <SelectItem value="+94">🇱🇰 +94</SelectItem>
                                <SelectItem value="+86">🇨🇳 +86</SelectItem>
                                <SelectItem value="+81">🇯🇵 +81</SelectItem>
                                <SelectItem value="+82">🇰🇷 +82</SelectItem>
                                <SelectItem value="+62">🇮🇩 +62</SelectItem>
                                <SelectItem value="+60">🇲🇾 +60</SelectItem>
                                <SelectItem value="+66">🇹🇭 +66</SelectItem>
                                <SelectItem value="+63">🇵🇭 +63</SelectItem>

                                {/* Middle East */}
                                <SelectItem value="+971">🇦🇪 +971</SelectItem>
                                <SelectItem value="+966">🇸🇦 +966</SelectItem>
                                <SelectItem value="+974">🇶🇦 +974</SelectItem>
                                <SelectItem value="+965">🇰🇼 +965</SelectItem>
                                <SelectItem value="+968">🇴🇲 +968</SelectItem>
                                <SelectItem value="+972">🇮🇱 +972</SelectItem>

                                {/* Africa */}
                                <SelectItem value="+20">🇪🇬 +20</SelectItem>
                                <SelectItem value="+234">🇳🇬 +234</SelectItem>
                                <SelectItem value="+254">🇰🇪 +254</SelectItem>
                                <SelectItem value="+27">🇿🇦 +27</SelectItem>
                                <SelectItem value="+212">🇲🇦 +212</SelectItem>

                                {/* Oceania */}
                                <SelectItem value="+61">🇦🇺 +61</SelectItem>
                                <SelectItem value="+64">🇳🇿 +64</SelectItem>

                                {/* South America */}
                                <SelectItem value="+55">🇧🇷 +55</SelectItem>
                                <SelectItem value="+54">🇦🇷 +54</SelectItem>
                                <SelectItem value="+57">🇨🇴 +57</SelectItem>
                                <SelectItem value="+56">🇨🇱 +56</SelectItem>
                                <SelectItem value="+51">🇵🇪 +51</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormControl>
                        )}
                      />
                      <FormControl className="flex-1">
                        <Input
                          {...field}
                          placeholder="1712345678"
                          className="flex-1 h-[47px] border border-[#645949] rounded-[8px] placeholder:text-[#616161]"
                        />
                      </FormControl>
                    </div>
                    <FormMessage className="text-red-500" />
                  </FormItem>
                )}
              />
            </div>

            <div>
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-normal leading-[150%] text-[#131313]">
                      Email Address<RequiredMark />
                    </FormLabel>
                    <FormControl>
                      <Input
                        disabled
                        className="w-full h-[47px] border border-[#645949] rounded-[8px] text-[#131313] placeholder:text-[#929292] text-sm font-normal leading-[150%]"
                        placeholder="alma.lawson@example.com"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-red-500" />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="hight"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-normal leading-[150%] text-[#131313]">
                      {lang === "fr"
                        ? "Taille"
                        : lang === "es"
                          ? "Altura"
                          : "Height"}
                    <RequiredMark />
                    </FormLabel>
                    <FormControl>
                      <Input
                        className="w-full h-[47px] border border-[#645949] rounded-[8px] text-[#131313] placeholder:text-[#929292] text-sm font-normal leading-[150%]"
                        placeholder="Enter hight"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-red-500" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="weight"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-normal leading-[150%] text-[#131313]">
                      Weight<RequiredMark />
                    </FormLabel>
                    <FormControl>
                      <Input
                        className="w-full h-[47px] border border-[#645949] rounded-[8px] text-[#131313] placeholder:text-[#929292] text-sm font-normal leading-[150%]"
                        placeholder="Enter weight"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-red-500" />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* <FormField
                                control={form.control}
                                name="dob"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="text-base font-normal leading-[150%] text-[#131313]">
                                            Date Of Birth
                                        </FormLabel>
                                        <Popover>
                                            <PopoverTrigger asChild>
                                                <FormControl>
                                                    <Button
                                                        variant="outline"
                                                        className={`w-full justify-start text-left h-12 ${!field.value && "text-muted-foreground"
                                                            }`}
                                                    >
                                                        {field.value instanceof Date && !isNaN(field.value.getTime())
                                                            ? format(field.value, "MMM dd, yyyy")
                                                            : "mm/dd/yyyy"}

                                                        <CalendarIcon className="ml-auto h-4 w-4" />
                                                    </Button>
                                                </FormControl>
                                            </PopoverTrigger>
                                            <PopoverContent
                                              className="notranslate w-auto p-0"
                                              align="start"
                                              translate="no"
                                            >
                                                <Calendar
                                                    mode="single"
                                                    selected={field.value ?? undefined}
                                                    onSelect={(date) => field.onChange(date ?? null)}
                                                    initialFocus
                                                />
                                            </PopoverContent>
                                        </Popover>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            /> */}

              <FormField
                control={form.control}
                name="dob"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-normal leading-[150%] text-[#131313]">
                      Age<RequiredMark />
                    </FormLabel>

                    {/* <FormControl>
                      <Input
                        className="w-full h-[47px] border border-[#645949] rounded-[8px] text-[#131313] placeholder:text-[#929292] text-sm font-normal leading-[150%]"
                        placeholder="Enter Age"
                        {...field}
                      />
                    </FormControl> */}

                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            className={`h-[47px] w-full justify-start rounded-[8px] border border-[#645949] text-left ${
                              !field.value && "text-muted-foreground"
                            }`}
                          >
                            {field.value
                              ? format(field.value, "dd MMM yyyy")
                              : "Select date"}

                            <CalendarIcon className="ml-auto h-4 w-4 opacity-70" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>

                      <PopoverContent
                        className="notranslate w-auto p-2 bg-white border-none"
                        align="start"
                        translate="no"
                      >
                        <Calendar
                          mode="single"
                          selected={field.value ?? undefined}
                          onSelect={(date) => field.onChange(date ?? null)}
                          captionLayout="dropdown"
                          fromYear={1970}
                          toYear={new Date().getFullYear()}
                          className="rounded-lg "
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>

                    <FormMessage className="text-red-500" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="birthdayPlace"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-normal leading-[150%] text-[#131313]">
                      Place of birth<RequiredMark />
                    </FormLabel>
                    <FormControl>
                      <Input
                        className="w-full h-[47px] border border-[#645949] rounded-[8px] text-[#131313] placeholder:text-[#929292] text-sm font-normal leading-[150%]"
                        placeholder="Enter Place of Birth"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-red-500" />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="citizenship"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-normal leading-[150%] text-[#131313]">
                      Citizenship<RequiredMark />
                    </FormLabel>
                    <FormControl>
                      <Input
                        className="w-full h-[47px] border border-[#645949] rounded-[8px] text-[#131313] placeholder:text-[#929292] text-sm font-normal leading-[150%]"
                        placeholder="Enter Citizenship"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-red-500" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="currentClub"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-normal leading-[150%] text-[#131313]">
                      Current Club<RequiredMark />
                    </FormLabel>
                    <FormControl>
                      <Input
                        className="w-full h-[47px] border border-[#645949] rounded-[8px] text-[#131313] placeholder:text-[#929292] text-sm font-normal leading-[150%]"
                        placeholder="Enter Current Club"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-red-500" />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="league"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-normal leading-[150%] text-[#131313]">
                      League<RequiredMark />
                    </FormLabel>
                    <FormControl>
                      <Input
                        className="w-full h-[47px] border border-[#645949] rounded-[8px] text-[#131313] placeholder:text-[#929292] text-sm font-normal leading-[150%]"
                        placeholder="Example : MLS Next"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-red-500" />
                  </FormItem>
                )}
              />
              {/* <FormField
                control={form.control}
                name="league"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-normal leading-[150%] text-[#131313]">
                      League (Select One)
                    </FormLabel>
                    <FormControl>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                      >
                        <SelectTrigger className="w-full h-[48px] py-2 px-3 rounded-[8px] border border-[#645949] text-base font-medium leading-[120%] text-[#131313]">
                          <SelectValue placeholder="Select League" />
                        </SelectTrigger>
                        <SelectContent
                          className="notranslate h-[200px] overflow-y-auto bg-white border-none"
                          translate="no"
                        >
                          <SelectItem className="cursor-pointer" value="nwsl">
                            NWSL
                          </SelectItem>
                          <SelectItem className="cursor-pointer" value="ecnl">
                            ECNL
                          </SelectItem>
                          <SelectItem
                            className="cursor-pointer"
                            value="usl super league"
                          >
                            USL Super League
                          </SelectItem>
                          <SelectItem className="cursor-pointer" value="travel">
                            Travel
                          </SelectItem>
                          <SelectItem
                            className="cursor-pointer"
                            value="ecnl rl"
                          >
                            ECNL RL
                          </SelectItem>
                          <SelectItem
                            className="cursor-pointer"
                            value="mls next"
                          >
                            MLS NEXT
                          </SelectItem>
                          <SelectItem className="cursor-pointer" value="npl">
                            NPL
                          </SelectItem>
                          <SelectItem className="cursor-pointer" value="pdl">
                            PDL
                          </SelectItem>
                          <SelectItem
                            className="cursor-pointer"
                            value="upsl division 1"
                          >
                            UPSL Division 1
                          </SelectItem>
                          <SelectItem
                            className="cursor-pointer"
                            value="upsl premier"
                          >
                            UPSL Premier
                          </SelectItem>
                          <SelectItem
                            className="cursor-pointer"
                            value="usl academy"
                          >
                            USL Academy
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </FormControl>
                    <FormMessage className="text-red-500" />
                  </FormItem>
                )}
              /> */}

              <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-normal leading-[150%] text-[#131313]">
                      Category<RequiredMark />
                    </FormLabel>
                    <FormControl>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                      >
                        <SelectTrigger className="w-full h-[48px] py-2 px-3 rounded-[8px] border border-[#645949] text-base font-medium leading-[120%] text-[#131313]">
                          <SelectValue placeholder="Select Category" />
                        </SelectTrigger>
                        <SelectContent
                          className="notranslate h-[200px] overflow-y-auto bg-white border-none"
                          translate="no"
                        >
                          <SelectItem
                            className="cursor-pointer"
                            value="semi-professional"
                          >
                            Semi Professional
                          </SelectItem>
                          <SelectItem
                            className="cursor-pointer"
                            value="professional"
                          >
                            Professional
                          </SelectItem>
                          <SelectItem className="cursor-pointer" value="adult">
                            Adult
                          </SelectItem>
                          <SelectItem className="cursor-pointer" value="U9">
                            U9
                          </SelectItem>
                          <SelectItem className="cursor-pointer" value="U10">
                            U10
                          </SelectItem>
                          <SelectItem className="cursor-pointer" value="U11">
                            U11
                          </SelectItem>
                          <SelectItem className="cursor-pointer" value="U12">
                            U12
                          </SelectItem>
                          <SelectItem className="cursor-pointer" value="U13">
                            U13
                          </SelectItem>
                          <SelectItem className="cursor-pointer" value="U14">
                            U14
                          </SelectItem>
                          <SelectItem className="cursor-pointer" value="U15">
                            U15
                          </SelectItem>
                          <SelectItem className="cursor-pointer" value="U16">
                            U16
                          </SelectItem>
                          <SelectItem className="cursor-pointer" value="U17">
                            U17
                          </SelectItem>
                          <SelectItem className="cursor-pointer" value="U18">
                            U18
                          </SelectItem>
                          <SelectItem className="cursor-pointer" value="U19">
                            U19
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </FormControl>
                    <FormMessage className="text-red-500" />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="foot"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-normal leading-[150%] text-[#131313]">
                      Foot (select: left - right - both)
                    </FormLabel>
                    <FormControl>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                      >
                        <SelectTrigger className="w-full h-[48px] py-2 px-3 rounded-[8px] border border-[#645949] text-base font-medium leading-[120%] text-[#131313]">
                          <SelectValue placeholder="Select Foot" />
                        </SelectTrigger>
                        <SelectContent
                          className="notranslate bg-white border-none"
                          translate="no"
                        >
                          <SelectItem className="cursor-pointer" value="left">
                            Left
                          </SelectItem>
                          <SelectItem className="cursor-pointer" value="right">
                            Right
                          </SelectItem>
                          <SelectItem className="cursor-pointer" value="both">
                            Both
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </FormControl>
                    <FormMessage className="text-red-500" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="position"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-normal leading-[150%] text-[#131313]">
                      Position (select up to 2)<RequiredMark />
                    </FormLabel>

                    <Popover>
                      <PopoverTrigger className="bg-white" asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            className="w-full h-[48px] justify-between rounded-[8px] border border-[#645949] bg-white"
                          >
                            {field.value?.length
                              ? field.value
                                  .map(
                                    (v) =>
                                      POSITIONS.find((p) => p.value === v)
                                        ?.label,
                                  )
                                  .join(", ")
                              : "Select position"}

                            <span className="ml-2">▾</span>
                          </Button>
                        </FormControl>
                      </PopoverTrigger>

                      <PopoverContent
                        className="notranslate min-w-[320px] p-3 bg-white border-none"
                        translate="no"
                      >
                        <div className="space-y-2">
                          {POSITIONS.map((pos) => {
                            const checked = field.value?.includes(pos.value);
                            const disabled =
                              !checked && field.value?.length >= 2;

                            return (
                              <label
                                key={pos.value}
                                className={`flex items-center gap-3 text-sm cursor-pointer ${
                                  disabled
                                    ? "opacity-50 cursor-not-allowed"
                                    : ""
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  disabled={disabled}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      field.onChange([
                                        ...field.value,
                                        pos.value,
                                      ]);
                                    } else {
                                      field.onChange(
                                        field.value.filter(
                                          (v) => v !== pos.value,
                                        ),
                                      );
                                    }
                                  }}
                                  className="h-4 w-4 accent-black"
                                />
                                {pos.label}
                              </label>
                            );
                          })}
                        </div>
                      </PopoverContent>
                    </Popover>

                    <FormMessage className="text-red-500" />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="agent"
                render={({ field }) => (
                  <FormItem className="md:col-span-1">
                    <FormLabel className="text-base font-normal leading-[150%] text-[#131313]">
                      Agent/Agency Name
                    </FormLabel>
                    <FormControl>
                      <Input
                        className="w-full h-[47px] border border-[#645949] rounded-[8px] text-[#131313] placeholder:text-[#929292] text-sm font-normal leading-[150%]"
                        placeholder="Enter Agent"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-red-500" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="socialMedia"
                render={({ field }) => (
                  <FormItem className="md:col-span-2">
                    <FormLabel className="text-base font-normal text-[#131313]">
                      Social Media
                    </FormLabel>

                    <div className="space-y-4">
                      {field.value?.map((item, index) => (
                        <div
                          key={index}
                          className="grid grid-cols-1 md:grid-cols-[1fr_2fr_auto] gap-3 items-center"
                        >
                          {/* Social Media Name */}
                          <Select
                            value={item.name}
                            onValueChange={(value) => {
                              const updated = [...(field.value ?? [])];
                              updated[index] = {
                                ...updated[index],
                                name: value as typeof item.name,
                              };
                              field.onChange(updated);
                            }}
                          >
                            <SelectTrigger className="h-[47px] border border-[#645949] rounded-[8px]">
                              <SelectValue placeholder="Select platform" />
                            </SelectTrigger>
                            <SelectContent
                              className="notranslate bg-white"
                              translate="no"
                            >
                              {SOCIAL_MEDIA_OPTIONS.map((option) => (
                                <SelectItem key={option} value={option}>
                                  {option}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>

                          {/* URL */}
                          <Input
                            placeholder="https://"
                            value={item.url}
                            onChange={(e) => {
                              const updated = [...(field.value ?? [])];
                              updated[index] = {
                                ...updated[index],
                                url: e.target.value,
                              };
                              field.onChange(updated);
                            }}
                            className="h-[47px] border border-[#645949] rounded-[8px] placeholder:text-[#645949]"
                          />

                          {/* DELETE BUTTON */}
                          <Button
                            type="button"
                            variant="outline"
                            className="p-2 bg-red-500 text-white border-red-400 rounded-[10px] hover:bg-red-50"
                            onClick={() => {
                              const updated = field.value?.filter(
                                (_, i) => i !== index,
                              );
                              field.onChange(updated);
                            }}
                          >
                            <X />
                          </Button>
                        </div>
                      ))}

                      {/* ADD NEW SOCIAL MEDIA */}
                      <Button
                        type="button"
                        variant="outline"
                        className="mt-2 border-2 border-primary rounded-[10px]"
                        onClick={() =>
                          field.onChange([
                            ...(field.value ?? []),
                            { name: "Facebook", url: "" },
                          ])
                        }
                      >
                        + Add Social Media
                      </Button>
                    </div>

                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="inSchoolOrCollege"
              render={({ field }) => (
                <FormItem className="space-y-3">
                  <FormLabel className="text-base font-normal leading-[150%] text-[#131313]">
                    Are you in Middle School or High School or
                    College/University?{" "}
                    <span className="text-primary">
                      (If you are not US or Canadians resident, your answer
                      should be NO)
                    </span>
                  </FormLabel>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      value={field.value}
                      className="flex flex-row items-center space-x-8"
                    >
                      <div className="flex items-center space-x-3">
                        <RadioGroupItem value="yes" id="yes" />
                        <label
                          htmlFor="yes"
                          className="cursor-pointer text-base font-medium text-[#131313]"
                        >
                          Yes
                        </label>
                      </div>
                      <div className="flex items-center space-x-3">
                        <RadioGroupItem value="no" id="no" />
                        <label
                          htmlFor="no"
                          className="cursor-pointer text-base font-medium text-[#131313]"
                        >
                          No
                        </label>
                      </div>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage className="text-red-500" />
                </FormItem>
              )}
            />

            {/* Conditional Education Fields */}
            {inSchoolOrCollege === "yes" && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <FormField
                    control={form.control}
                    name="institute"
                    render={({ field }) => (
                      <FormItem>
                        {/* <FormLabel className="text-base font-normal leading-[150%] text-[#131313]">
                                                    School Name
                                                </FormLabel> */}
                        <FormControl>
                          <RadioGroup
                            onValueChange={field.onChange}
                            value={field.value}
                            className="flex flex-col md:flex-row items-start md:items-center md:space-x-8 pt-2 "
                          >
                            <div className="flex items-center space-x-3">
                              <RadioGroupItem
                                value="middle school"
                                id="middle school"
                              />
                              <label
                                htmlFor="middle school"
                                className="cursor-pointer text-base font-medium text-[#131313]"
                              >
                                Middle School
                              </label>
                            </div>

                            <div className="flex items-center space-x-3">
                              <RadioGroupItem
                                value="high school"
                                id="high school"
                              />
                              <label
                                htmlFor="high school"
                                className="cursor-pointer text-base font-medium text-[#131313]"
                              >
                                High School
                              </label>
                            </div>

                            <div className="flex items-center space-x-3 pb-5 md:pb-0">
                              <RadioGroupItem
                                value="college / university"
                                id="college / university"
                              />
                              <label
                                htmlFor="college / university"
                                className="cursor-pointer text-base font-medium text-[#131313]"
                              >
                                College/University
                              </label>
                            </div>
                          </RadioGroup>
                        </FormControl>
                        <FormMessage className="text-red-500" />
                      </FormItem>
                    )}
                  />
                </div>

                {/* GPA field: show only if College / University is selected */}
                {/* GPA field: show if High School OR College / University */}
                {["high school", "college / university"].includes(
                  form.watch("institute") ?? "",
                ) && (
                  <div className="md:col-span-1 -mt-9">
                    <FormField
                      control={form.control}
                      name="gpa"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-base font-normal leading-[150%] text-[#131313]">
                            GPA
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Enter GPA"
                              {...field}
                              className="w-full h-[47px] border border-[#645949] rounded-[8px] text-[#131313] placeholder:text-[#929292]"
                            />
                          </FormControl>
                          <FormMessage className="text-red-500" />
                        </FormItem>
                      )}
                    />
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {inSchoolOrCollege === "yes" && (
                <FormField
                  control={form.control}
                  name="schoolName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-base font-normal leading-[150%] text-[#131313]">
                        School Name
                      </FormLabel>
                      <FormControl>
                        <Input
                          className="w-full h-[47px] border border-[#645949] rounded-[8px] text-[#131313] placeholder:text-[#929292] text-sm font-normal leading-[150%]"
                          placeholder="Example: College - St Thomas"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage className="text-red-500" />
                    </FormItem>
                  )}
                />
              )}
            </div>

            <div className="w-full flex items-center justify-end">
              <Button
                className="h-[48px] px-10 py-2 rounded-[10px] text-base font-semibold text-white leading-[120%]"
                disabled={isPending}
                type="submit"
              >
                {isPending ? "Updating..." : "Update Profile"}
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
};

export default PersonalInformationForm;
