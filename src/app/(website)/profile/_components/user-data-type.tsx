// ======================
// Root API Response
// ======================
export interface UserProfileApiResponse {
  statusCode: number;
  success: boolean;
  message: string;
  data: UserProfileData;
}

// ======================
// Data Wrapper
// ======================
export interface UserProfileData {
  user: User;
  // stats: Stats
  reports: Report[];
  // transferHistory: TransferHistory[]
}

// ======================
// User Type
// ======================

export interface SocialMedia {
  _id: string;
  name: string;
  url: string;
}

export interface User {
  _id: string;

  firstName: string;
  lastName: string;
  email: string;
  password: string;

  role: "admin" | "player" | "gk" | "guest";
  provider: "credentials" | "google" | "facebook";

  profileImage: string;
  isProfileCompleted: boolean;
  verified: boolean;
  phone: string;
  phoneCode: string;
  schoolName: string;
  nationality: string;
  position: string[];
  playingVideo: string[];

  isSubscription: boolean;
  subscription: string | null;
  subscriptionExpiry: string | null;

  createdAt: string; // ISO string
  updatedAt: string; // ISO string;
  lastLogin: string;

  birthdayPlace: string | null;
  category: string | null;
  citizenship: string | null;
  currentClub: string | null;

  dob: string | null; // ISO string
  // age: number;

  foot: "left" | "right" | "both";
  gender: "male" | "female" | "other";

  gpa: string | null;
  hight: string | null;
  weight: string | null;
  agent: string;
  inSchoolOrCollege: boolean;
  institute: "middle school" | "high school" | "college / university" | null;

  league: string | null;
  jerseyNumber: string | null;
  teamName: string | null;

  followers: string[];
  following: string[];

  socialMedia: SocialMedia[];

  __v: number;
}

export function isProfileComplete(user?: Partial<User> | null): boolean {
  if (!user) return false;

  const hasMinimumLength = (value?: string | null, minimum = 1) =>
    typeof value === "string" && value.trim().length >= minimum;

  const hasRequiredProfileFields =
    hasMinimumLength(user.firstName, 2) &&
    hasMinimumLength(user.lastName, 2) &&
    hasMinimumLength(user.jerseyNumber) &&
    hasMinimumLength(user.email, 2) &&
    hasMinimumLength(user.hight, 2) &&
    hasMinimumLength(user.weight, 2) &&
    hasMinimumLength(user.citizenship, 2) &&
    hasMinimumLength(user.nationality, 2) &&
    hasMinimumLength(user.currentClub, 2) &&
    typeof user.dob === "string" &&
    !Number.isNaN(Date.parse(user.dob)) &&
    hasMinimumLength(user.birthdayPlace, 2) &&
    hasMinimumLength(user.gender) &&
    hasMinimumLength(user.league) &&
    hasMinimumLength(user.category) &&
    Array.isArray(user.position) &&
    user.position.length >= 1 &&
    user.position.length <= 2 &&
    hasMinimumLength(user.profileImage);

  if (!hasRequiredProfileFields) return false;

  if (user.inSchoolOrCollege) {
    if (!hasMinimumLength(user.institute)) return false;

    if (
      ["high school", "college / university"].includes(
        user.institute?.toLowerCase() ?? "",
      ) &&
      !hasMinimumLength(user.gpa)
    ) {
      return false;
    }
  }

  return true;
}
