"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import HoroscopeChart from "@/components/profile/HoroscopeChart";
import Navbar from "@/components/shared/Navbar";
import BackButton from "@/components/shared/BackButton";
import Button from "@/components/shared/Button";
import ComboField from "@/components/shared/ComboField";
import {
  emptyHoroscopeChart,
  horoscopeChartHouseKeys,
  normalizeHoroscopeChartInput,
} from "@/lib/horoscope";
import {
  AGE_RANGE_OPTIONS,
  CITY_OPTIONS,
  COMMUNITY_OPTIONS,
  CITIES_BY_STATE,
  EDUCATION_OPTIONS,
  PROFESSION_OPTIONS,
  RELIGION_OPTIONS,
  STATE_OPTIONS,
} from "@/lib/profile-options";

type Photo = {
  id: number;
  url: string;
  status: string;
  isPrimary: boolean;
};

type InitialValues = {
  name: string | null;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  gender: string | null;
  birthDate: Date | null;
  maritalStatus: string | null;
  height: string | null;
  profession: string | null;
  education: string | null;
  city: string | null;
  state: string | null;
  religion: string | null;
  community: string | null;
  motherTongue: string | null;
  bio: string | null;
  photos: Photo[];
  familyDetails: {
    fatherName: string;
    motherName: string;
    totalBrothers: number;
    totalSisters: number;
    marriedBrothers: number;
    marriedSisters: number;
  } | null;
  horoscope: {
    horoscopeAvailable: boolean;
    manglik: boolean;
    nakshatra: string;
    rashi: string;
    gotra: string;
    gan: string | null;
    nadi: string | null;
    charan: string | null;
    chart: unknown;
  } | null;
  preferences: {
    preferredAgeRange: string | null;
    religionCommunity: string | null;
    locationPreference: string | null;
    castePreference: string | null;
    subCastePreference: string | null;
    expectations: string | null;
  } | null;
} | null;

const MAX_PHOTOS = 6;
const MAX_PHOTO_BYTES = 1024 * 1024;

export default function ProfileEditForm({
  initialValues,
}: {
  initialValues: InitialValues;
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState(initialValues?.name ?? "");
  const [gender, setGender] = useState(initialValues?.gender ?? "");
  const [birthDate, setBirthDate] = useState(
    initialValues?.birthDate
      ? new Date(initialValues.birthDate).toISOString().slice(0, 10)
      : ""
  );
  const [maritalStatus, setMaritalStatus] = useState(
    initialValues?.maritalStatus ?? ""
  );
  const [height, setHeight] = useState(initialValues?.height ?? "");
  const [profession, setProfession] = useState(
    initialValues?.profession ?? ""
  );
  const [education, setEducation] = useState(initialValues?.education ?? "");
  const [city, setCity] = useState(initialValues?.city ?? "");
  const [state, setState] = useState(initialValues?.state ?? "");
  const [religion, setReligion] = useState(initialValues?.religion ?? "");
  const [community, setCommunity] = useState(initialValues?.community ?? "");
  const [motherTongue, setMotherTongue] = useState(
    initialValues?.motherTongue ?? ""
  );
  const [bio, setBio] = useState(initialValues?.bio ?? "");
  const [fatherName, setFatherName] = useState(
    initialValues?.familyDetails?.fatherName ?? ""
  );
  const [motherName, setMotherName] = useState(
    initialValues?.familyDetails?.motherName ?? ""
  );
  const [totalBrothers, setTotalBrothers] = useState(
    String(initialValues?.familyDetails?.totalBrothers ?? 0)
  );
  const [totalSisters, setTotalSisters] = useState(
    String(initialValues?.familyDetails?.totalSisters ?? 0)
  );
  const [marriedBrothers, setMarriedBrothers] = useState(
    String(initialValues?.familyDetails?.marriedBrothers ?? 0)
  );
  const [marriedSisters, setMarriedSisters] = useState(
    String(initialValues?.familyDetails?.marriedSisters ?? 0)
  );
  const [horoscopeAvailable, setHoroscopeAvailable] = useState(
    initialValues?.horoscope?.horoscopeAvailable ?? false
  );
  const [includeHoroscope, setIncludeHoroscope] = useState(
    Boolean(initialValues?.horoscope)
  );
  const [manglik, setManglik] = useState(
    initialValues?.horoscope?.manglik ?? false
  );
  const [nakshatra, setNakshatra] = useState(
    initialValues?.horoscope?.nakshatra ?? ""
  );
  const [rashi, setRashi] = useState(initialValues?.horoscope?.rashi ?? "");
  const [gotra, setGotra] = useState(initialValues?.horoscope?.gotra ?? "");
  const [gan, setGan] = useState(initialValues?.horoscope?.gan ?? "");
  const [nadi, setNadi] = useState(initialValues?.horoscope?.nadi ?? "");
  const [charan, setCharan] = useState(initialValues?.horoscope?.charan ?? "");
  const [chartValues, setChartValues] = useState(
    normalizeHoroscopeChartInput(initialValues?.horoscope?.chart) ?? {
      ...emptyHoroscopeChart,
    }
  );
  const [preferredAgeRange, setPreferredAgeRange] = useState(
    initialValues?.preferences?.preferredAgeRange ?? ""
  );
  const [religionCommunity, setReligionCommunity] = useState(
    initialValues?.preferences?.religionCommunity ?? ""
  );
  const [locationPreference, setLocationPreference] = useState(
    initialValues?.preferences?.locationPreference ?? ""
  );
  const [castePreference, setCastePreference] = useState(
    initialValues?.preferences?.castePreference ?? ""
  );
  const [subCastePreference, setSubCastePreference] = useState(
    initialValues?.preferences?.subCastePreference ?? ""
  );
  const [expectations, setExpectations] = useState(
    initialValues?.preferences?.expectations ?? ""
  );
  const [existingPhotos, setExistingPhotos] = useState<Photo[]>(
    initialValues?.photos ?? []
  );
  const [newPhotos, setNewPhotos] = useState<File[]>([]);
  const [newPhotoPreviews, setNewPhotoPreviews] = useState<string[]>([]);
  const [primaryPhotoIndex, setPrimaryPhotoIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{[key: string]: string}>({});
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const previewChart = includeHoroscope
    ? normalizeHoroscopeChartInput(chartValues)
    : null;

  const totalPhotoCount = existingPhotos.length + newPhotos.length;

  useEffect(() => {
    const previews = newPhotos.map((file) => URL.createObjectURL(file));
    setNewPhotoPreviews(previews);
    return () => {
      previews.forEach((preview) => URL.revokeObjectURL(preview));
    };
  }, [newPhotos]);

  useEffect(() => {
    if (totalPhotoCount === 0) {
      setPrimaryPhotoIndex(0);
      return;
    }
    if (primaryPhotoIndex >= totalPhotoCount) {
      setPrimaryPhotoIndex(0);
    }
  }, [totalPhotoCount, primaryPhotoIndex]);

  const updateChartValue = (
    houseKey: (typeof horoscopeChartHouseKeys)[number],
    value: string
  ) => {
    setChartValues((current) => ({
      ...current,
      [houseKey]: value,
    }));
  };

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    const incoming = Array.from(files);
    const valid = incoming.filter(
      (file) => file.type.startsWith("image/") && file.size <= MAX_PHOTO_BYTES
    );
    const oversized = incoming.filter((file) => file.size > MAX_PHOTO_BYTES);
    if (oversized.length > 0) {
      setPhotoError(
        `Photo must be 1 MB or less. ${oversized.length} ${
          oversized.length === 1 ? "" : "s"
        } .`
      );
    } else {
      setPhotoError(null);
    }
    const currentPhotos = newPhotos;
    const next = [...currentPhotos, ...valid];
    if (next.length > 0 && next.length + existingPhotos.length > MAX_PHOTOS) {
      setPhotoError(`You can only have up to ${MAX_PHOTOS} photos total.`);
      return;
    }
    setNewPhotos(next);
  };

  const removeNewPhoto = (index: number) => {
    setNewPhotos((prev) => prev.filter((_, i) => i !== index));
    setPrimaryPhotoIndex((current) => {
      if (current === index) return 0;
      if (index < current) return Math.max(0, current - 1);
      return current;
    });
  };

  const removeExistingPhoto = async (photoId: number) => {
    try {
      const res = await fetch(`/api/photos?id=${photoId}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setPhotoError(data.error ?? "Failed to delete photo.");
        return;
      }
      setExistingPhotos((prev) => prev.filter((p) => p.id !== photoId));
    } catch {
      setPhotoError("Failed to delete photo.");
    }
  };

  const setPrimaryExistingPhoto = async (photoId: number) => {
    try {
      const res = await fetch("/api/photos", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ photoId }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setPhotoError(data.error ?? "Failed to set primary photo.");
        return;
      }
      setExistingPhotos((prev) =>
        prev.map((p) => ({ ...p, isPrimary: p.id === photoId }))
      );
      setPrimaryPhotoIndex(existingPhotos.findIndex((p) => p.id === photoId));
    } catch {
      setPhotoError("Failed to set primary photo.");
    }
  };

  const validatePrimaryPhoto = async (file: File | undefined) => {
    if (!file) return null;
    if (file.size > MAX_PHOTO_BYTES) {
      return "The primary photo must be 1MB or smaller.";
    }
    return null;
  };

  const uploadPhotos = async (orderedFiles: File[]) => {
    const signatureRes = await fetch("/api/upload/signature", {
      method: "POST",
      credentials: "include",
    });
    if (!signatureRes.ok) {
      throw new Error("Failed to get upload signature");
    }
    const signatureData = (await signatureRes.json()) as {
      cloudName: string;
      apiKey: string;
      timestamp: number;
      folder: string;
      signature: string;
      maxFileSize: number;
    };

    const uploads = await Promise.all(
      orderedFiles.map(async (file) => {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("api_key", signatureData.apiKey);
        formData.append("timestamp", signatureData.timestamp.toString());
        formData.append("folder", signatureData.folder);
        formData.append("signature", signatureData.signature);

        const uploadRes = await fetch(
          `https://api.cloudinary.com/v1_1/${signatureData.cloudName}/image/upload`,
          {
            method: "POST",
            body: formData,
          }
        );

        if (!uploadRes.ok) {
          throw new Error("Image upload failed");
        }

        const uploadData = (await uploadRes.json()) as {
          secure_url: string;
          public_id: string;
        };

        return {
          url: uploadData.secure_url,
          publicId: uploadData.public_id,
        };
      })
    );

    for (let i = 0; i < uploads.length; i++) {
      const upload = uploads[i];
      // New photo uploaded is primary if it's the first one being uploaded and there are no other new photos after it,
      // or if its position matches primaryPhotoIndex
      const overallIndex = existingPhotos.length + i;
      const isPrimary = overallIndex === primaryPhotoIndex;

      const res = await fetch("/api/photos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          url: upload.url,
          publicId: upload.publicId,
          isPrimary,
        }),
      });
      if (!res.ok) {
        throw new Error("Failed to save photo.");
      }

      // If this photo is marked as primary, unset primary on existing photos
      if (isPrimary) {
        try {
          for (const existingPhoto of existingPhotos) {
            if (existingPhoto.isPrimary) {
              await fetch("/api/photos", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({
                  photoId: existingPhoto.id,
                  isPrimary: false,
                }),
              });
            }
          }
        } catch {
          // Continue even if unset fails
        }
      }
    }
  };

  const handleDeleteRequest = async () => {
    setDeleteLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/profile/delete-request", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to request deletion.");
        return;
      }
      router.push("/revive-account");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setPhotoError(null);
    setFieldErrors({});

    const newFieldErrors: {[key: string]: string} = {};

    if (!fullName.trim()) newFieldErrors.fullName = "This field is required";
    if (!gender.trim()) newFieldErrors.gender = "This field is required";
    if (!birthDate.trim()) newFieldErrors.birthDate = "This field is required";
    if (!maritalStatus.trim()) newFieldErrors.maritalStatus = "This field is required";
    if (!height.trim()) newFieldErrors.height = "This field is required";
    if (!profession.trim()) newFieldErrors.profession = "This field is required";
    if (!education.trim()) newFieldErrors.education = "This field is required";
    if (!city.trim()) newFieldErrors.city = "This field is required";
    if (
      state.trim() &&
      CITIES_BY_STATE[state.trim()] &&
      city.trim() &&
      CITY_OPTIONS.includes(city.trim()) &&
      !CITIES_BY_STATE[state.trim()].includes(city.trim())
    ) {
      newFieldErrors.city = `${city.trim()} is not in ${state.trim()}`;
    }
    if (!religion.trim()) newFieldErrors.religion = "This field is required";
    if (!community.trim()) newFieldErrors.community = "This field is required";
    if (!motherTongue.trim()) newFieldErrors.motherTongue = "This field is required";
    if (!fatherName.trim()) newFieldErrors.fatherName = "This field is required";
    if (!motherName.trim()) newFieldErrors.motherName = "This field is required";
    if (includeHoroscope) {
      if (!nakshatra.trim()) newFieldErrors.nakshatra = "This field is required";
      if (!rashi.trim()) newFieldErrors.rashi = "This field is required";
      if (!gotra.trim()) newFieldErrors.gotra = "This field is required";
    }
    if (!preferredAgeRange.trim()) newFieldErrors.preferredAgeRange = "This field is required";
    if (!religionCommunity.trim()) newFieldErrors.religionCommunity = "This field is required";
    if (!locationPreference.trim()) newFieldErrors.locationPreference = "This field is required";
    if (!castePreference.trim()) newFieldErrors.castePreference = "This field is required";
    if (!subCastePreference.trim()) newFieldErrors.subCastePreference = "This field is required";
    if (!expectations.trim()) newFieldErrors.expectations = "This field is required";

    if (Object.keys(newFieldErrors).length > 0) {
      setFieldErrors(newFieldErrors);
      setError("Please fill in all required fields highlighted in red.");
      return;
    }

    const parsedChart = includeHoroscope
      ? normalizeHoroscopeChartInput(chartValues)
      : null;

    const parsedTotalBrothers = Number(totalBrothers);
    const parsedTotalSisters = Number(totalSisters);
    const parsedMarriedBrothers = Number(marriedBrothers);
    const parsedMarriedSisters = Number(marriedSisters);
    const siblingCounts = [
      parsedTotalBrothers,
      parsedTotalSisters,
      parsedMarriedBrothers,
      parsedMarriedSisters,
    ];

    if (
      siblingCounts.some(
        (value) => !Number.isInteger(value) || Number.isNaN(value) || value < 0
      )
    ) {
      setError("Sibling counts must be whole numbers starting from 0.");
      return;
    }

    if (
      parsedMarriedBrothers > parsedTotalBrothers ||
      parsedMarriedSisters > parsedTotalSisters
    ) {
      setError("Married sibling counts cannot exceed total siblings.");
      return;
    }

    setLoading(true);

    if (newPhotos.length > 0) {
      const validationError = await validatePrimaryPhoto(newPhotos[0]);
      if (validationError) {
        setLoading(false);
        setPhotoError(validationError);
        return;
      }

      setUploading(true);
      try {
        await uploadPhotos(newPhotos);
      } catch (uploadError) {
        setLoading(false);
        setUploading(false);
        setError(
          uploadError instanceof Error
            ? uploadError.message
            : "Failed to upload photos."
        );
        return;
      }
      setUploading(false);
    }

    const response = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        fullName,
        gender,
        birthDate,
        maritalStatus,
        height,
        profession,
        education,
        city,
        state,
        religion,
        community,
        motherTongue,
        bio,
        familyDetails: {
          fatherName,
          motherName,
          totalBrothers: parsedTotalBrothers,
          totalSisters: parsedTotalSisters,
          marriedBrothers: parsedMarriedBrothers,
          marriedSisters: parsedMarriedSisters,
        },
        horoscopeEnabled: includeHoroscope,
        horoscope: includeHoroscope
          ? {
              horoscopeAvailable,
              manglik,
              nakshatra,
              rashi,
              gotra,
              gan,
              nadi,
              charan,
              chart: parsedChart,
            }
          : undefined,
        preferences: {
          preferredAgeRange,
          religionCommunity,
          locationPreference,
          castePreference,
          subCastePreference,
          expectations,
        },
      }),
    });
    setLoading(false);

    if (!response.ok) {
      const data = (await response.json()) as { error?: string };
      setError(data.error ?? "Failed to update profile.");
      return;
    }

    setFieldErrors({});
    setSuccess("Profile updated successfully.");
    router.push("/profile");
  };

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950">
      <Navbar />
      <main className="w-full px-3 py-6 sm:px-6 sm:py-10 lg:px-8">
        <div className="glass-card rounded-3xl p-4 sm:p-8">
          <div className="space-y-4">
            <BackButton fallbackHref="/profile" />
            <h1 className="font-serif text-2xl text-slate-900 dark:text-white sm:text-3xl">
              Edit profile
            </h1>
          </div>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Update your profile information and photos.
          </p>
          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                Photos ({totalPhotoCount}/{MAX_PHOTOS})
              </p>
            </div>
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-6">
                {existingPhotos.map((photo, index) => (
                  <div
                    key={photo.id}
                    className={`relative aspect-square rounded-2xl overflow-hidden border-2 ${
                      photo.isPrimary
                        ? "border-brand-400"
                        : "border-transparent"
                    }`}
                  >
                    <img
                      src={photo.url}
                      alt={`Photo ${index + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setPrimaryExistingPhoto(photo.id)}
                      className="absolute left-1 top-1 rounded-full bg-black/50 px-2 py-1 text-[10px] text-white sm:text-xs"
                    >
                      {photo.isPrimary ? "Primary" : "Set Primary"}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeExistingPhoto(photo.id)}
                      className="absolute right-1 top-1 rounded-full bg-red-500/80 p-1 text-white"
                    >
                      ✕
                    </button>
                  </div>
                ))}
                {newPhotoPreviews.map((preview, index) => (
                  <div
                    key={`new-${index}`}
                    className={`relative aspect-square rounded-2xl overflow-hidden border-2 ${
                      existingPhotos.length + index === primaryPhotoIndex
                        ? "border-brand-400"
                        : "border-transparent"
                    }`}
                  >
                    <img
                      src={preview}
                      alt={`New photo ${index + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const newIdx = existingPhotos.length + index;
                        if (totalPhotoCount === 1) {
                          setPrimaryPhotoIndex(0);
                        } else {
                          setPrimaryPhotoIndex(
                            newIdx === primaryPhotoIndex
                              ? 0
                              : newIdx
                          );
                        }
                      }}
                      className="absolute left-1 top-1 rounded-full bg-black/50 px-2 py-1 text-[10px] text-white sm:text-xs"
                    >
                      {existingPhotos.length + index === primaryPhotoIndex
                        ? "Primary"
                        : "Set Primary"}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeNewPhoto(index)}
                      className="absolute right-1 top-1 rounded-full bg-red-500/80 p-1 text-white"
                    >
                      ✕
                    </button>
                  </div>
                ))}
                {totalPhotoCount < MAX_PHOTOS && (
                  <label className="flex aspect-square cursor-pointer items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 text-slate-400 hover:border-brand-300 hover:text-brand-400">
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => handleFiles(e.target.files)}
                    />
                    <span className="text-3xl">+</span>
                  </label>
                )}
              </div>
              {photoError && (
                <p className="text-sm text-red-500">{photoError}</p>
              )}
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                Basic details
              </p>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <input
                  className={`w-full rounded-2xl border bg-white/80 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-brand-300 dark:bg-white/5 dark:text-white ${
                    fieldErrors.fullName ? 'border-red-300' : 'border-slate-200 dark:border-white/10'
                  }`}
                  placeholder="Full name"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                />
                {fieldErrors.fullName && (
                  <p className="mt-1 text-sm text-red-500">{fieldErrors.fullName}</p>
                )}
              </div>
              <div>
                <select
                  className={`w-full rounded-2xl border bg-white/80 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-brand-300 dark:bg-white/5 dark:text-white ${
                    fieldErrors.gender ? 'border-red-300' : 'border-slate-200 dark:border-white/10'
                  }`}
                  value={gender}
                  onChange={(event) => setGender(event.target.value)}
                >
                  <option value="">Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
                {fieldErrors.gender && (
                  <p className="mt-1 text-sm text-red-500">{fieldErrors.gender}</p>
                )}
              </div>
              <div>
                <input
                  className={`w-full rounded-2xl border bg-white/80 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-brand-300 dark:bg-white/5 dark:text-white ${
                    fieldErrors.birthDate ? 'border-red-300' : 'border-slate-200 dark:border-white/10'
                  }`}
                  type="date"
                  value={birthDate}
                  onChange={(event) => setBirthDate(event.target.value)}
                />
                {fieldErrors.birthDate && (
                  <p className="mt-1 text-sm text-red-500">{fieldErrors.birthDate}</p>
                )}
              </div>
              <div>
                <input
                  className={`w-full rounded-2xl border bg-white/80 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-brand-300 dark:bg-white/5 dark:text-white ${
                    fieldErrors.maritalStatus ? 'border-red-300' : 'border-slate-200 dark:border-white/10'
                  }`}
                  placeholder="Marital status"
                  value={maritalStatus}
                  onChange={(event) => setMaritalStatus(event.target.value)}
                />
                {fieldErrors.maritalStatus && (
                  <p className="mt-1 text-sm text-red-500">{fieldErrors.maritalStatus}</p>
                )}
              </div>
              <div>
                <input
                  className={`w-full rounded-2xl border bg-white/80 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-brand-300 dark:bg-white/5 dark:text-white ${
                    fieldErrors.height ? 'border-red-300' : 'border-slate-200 dark:border-white/10'
                  }`}
                  placeholder="Height (e.g. 5ft 6in)"
                  value={height}
                  onChange={(event) => setHeight(event.target.value)}
                />
                {fieldErrors.height && (
                  <p className="mt-1 text-sm text-red-500">{fieldErrors.height}</p>
                )}
              </div>
              <ComboField
                label="Profession"
                listId="profession-options"
                value={profession}
                options={PROFESSION_OPTIONS}
                error={fieldErrors.profession}
                onChange={setProfession}
              />
              <ComboField
                label="Education"
                listId="education-options"
                value={education}
                options={EDUCATION_OPTIONS}
                error={fieldErrors.education}
                onChange={setEducation}
              />
              <ComboField
                label="State"
                listId="state-options"
                value={state}
                options={STATE_OPTIONS}
                error={fieldErrors.state}
                onChange={setState}
              />
              <ComboField
                label="City"
                listId="city-options"
                value={city}
                options={
                  state ? (CITIES_BY_STATE[state] ?? CITY_OPTIONS) : CITY_OPTIONS
                }
                error={fieldErrors.city}
                onChange={setCity}
              />
              <ComboField
                label="Religion"
                listId="religion-options"
                value={religion}
                options={RELIGION_OPTIONS}
                error={fieldErrors.religion}
                onChange={setReligion}
              />
              <ComboField
                label="Community / Caste"
                listId="community-options"
                value={community}
                options={COMMUNITY_OPTIONS}
                error={fieldErrors.community}
                onChange={setCommunity}
              />
              <div>
                <input
                  className={`w-full rounded-2xl border bg-white/80 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-brand-300 dark:bg-white/5 dark:text-white ${
                    fieldErrors.motherTongue ? 'border-red-300' : 'border-slate-200 dark:border-white/10'
                  }`}
                  placeholder="Mother tongue"
                  value={motherTongue}
                  onChange={(event) => setMotherTongue(event.target.value)}
                />
                {fieldErrors.motherTongue && (
                  <p className="mt-1 text-sm text-red-500">{fieldErrors.motherTongue}</p>
                )}
              </div>
            </div>
            <textarea
              className="w-full rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-brand-300 dark:border-white/10 dark:bg-white/5 dark:text-white"
              rows={4}
              placeholder="Short bio"
              value={bio}
              onChange={(event) => setBio(event.target.value)}
            />
            <div className="pt-4">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                Family details
              </p>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <input
                  className={`w-full rounded-2xl border bg-white/80 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-brand-300 dark:bg-white/5 dark:text-white ${
                    fieldErrors.fatherName ? 'border-red-300' : 'border-slate-200 dark:border-white/10'
                  }`}
                  placeholder="Father full name"
                  value={fatherName}
                  onChange={(event) => setFatherName(event.target.value)}
                />
                {fieldErrors.fatherName && (
                  <p className="mt-1 text-sm text-red-500">{fieldErrors.fatherName}</p>
                )}
              </div>
              <div>
                <input
                  className={`w-full rounded-2xl border bg-white/80 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-brand-300 dark:bg-white/5 dark:text-white ${
                    fieldErrors.motherName ? 'border-red-300' : 'border-slate-200 dark:border-white/10'
                  }`}
                  placeholder="Mother full name"
                  value={motherName}
                  onChange={(event) => setMotherName(event.target.value)}
                />
                {fieldErrors.motherName && (
                  <p className="mt-1 text-sm text-red-500">{fieldErrors.motherName}</p>
                )}
              </div>
              <input
                className="w-full rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-brand-300 dark:border-white/10 dark:bg-white/5 dark:text-white"
                type="number"
                min="0"
                placeholder="Total brothers"
                value={totalBrothers}
                onChange={(event) => setTotalBrothers(event.target.value)}
              />
              <input
                className="w-full rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-brand-300 dark:border-white/10 dark:bg-white/5 dark:text-white"
                type="number"
                min="0"
                placeholder="Married brothers"
                value={marriedBrothers}
                onChange={(event) => setMarriedBrothers(event.target.value)}
              />
              <input
                className="w-full rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-brand-300 dark:border-white/10 dark:bg-white/5 dark:text-white"
                type="number"
                min="0"
                placeholder="Total sisters"
                value={totalSisters}
                onChange={(event) => setTotalSisters(event.target.value)}
              />
              <input
                className="w-full rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-brand-300 dark:border-white/10 dark:bg-white/5 dark:text-white"
                type="number"
                min="0"
                placeholder="Married sisters"
                value={marriedSisters}
                onChange={(event) => setMarriedSisters(event.target.value)}
              />
            </div>
            <div className="pt-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                  Horoscope
                </p>
                <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500 dark:border-white/20 dark:bg-white/10"
                    checked={includeHoroscope}
                    onChange={(event) => setIncludeHoroscope(event.target.checked)}
                  />
                  Add horoscope details (optional)
                </label>
              </div>
            </div>
            {includeHoroscope ? (
            <>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <select
                  className="w-full rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-brand-300 dark:border-white/10 dark:bg-white/5 dark:text-white"
                  value={horoscopeAvailable ? "Yes" : "No"}
                  onChange={(event) =>
                    setHoroscopeAvailable(event.target.value === "Yes")
                  }
                >
                  <option value="Yes">Horoscope available: Yes</option>
                  <option value="No">Horoscope available: No</option>
                </select>
              </div>
              <div>
                <select
                  className="w-full rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-brand-300 dark:border-white/10 dark:bg-white/5 dark:text-white"
                  value={manglik ? "Yes" : "No"}
                  onChange={(event) => setManglik(event.target.value === "Yes")}
                >
                  <option value="Yes">Manglik: Yes</option>
                  <option value="No">Manglik: No</option>
                </select>
              </div>
              <div>
                <input
                  className={`w-full rounded-2xl border bg-white/80 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-brand-300 dark:bg-white/5 dark:text-white ${
                    fieldErrors.nakshatra ? 'border-red-300' : 'border-slate-200 dark:border-white/10'
                  }`}
                  placeholder="Nakshatra"
                  value={nakshatra}
                  onChange={(event) => setNakshatra(event.target.value)}
                />
                {fieldErrors.nakshatra && (
                  <p className="mt-1 text-sm text-red-500">{fieldErrors.nakshatra}</p>
                )}
              </div>
              <div>
                <input
                  className={`w-full rounded-2xl border bg-white/80 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-brand-300 dark:bg-white/5 dark:text-white ${
                    fieldErrors.rashi ? 'border-red-300' : 'border-slate-200 dark:border-white/10'
                  }`}
                  placeholder="Rashi"
                  value={rashi}
                  onChange={(event) => setRashi(event.target.value)}
                />
                {fieldErrors.rashi && (
                  <p className="mt-1 text-sm text-red-500">{fieldErrors.rashi}</p>
                )}
              </div>
              <div className="md:col-span-2">
                <input
                  className={`w-full rounded-2xl border bg-white/80 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-brand-300 dark:bg-white/5 dark:text-white ${
                    fieldErrors.gotra ? 'border-red-300' : 'border-slate-200 dark:border-white/10'
                  }`}
                  placeholder="Gotra"
                  value={gotra}
                  onChange={(event) => setGotra(event.target.value)}
                />
                {fieldErrors.gotra && (
                  <p className="mt-1 text-sm text-red-500">{fieldErrors.gotra}</p>
                )}
              </div>
              <input
                className="w-full rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-brand-300 dark:border-white/10 dark:bg-white/5 dark:text-white"
                placeholder="Gan"
                value={gan}
                onChange={(event) => setGan(event.target.value)}
              />
              <input
                className="w-full rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-brand-300 dark:border-white/10 dark:bg-white/5 dark:text-white"
                placeholder="Nadi"
                value={nadi}
                onChange={(event) => setNadi(event.target.value)}
              />
              <input
                className="w-full rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-brand-300 dark:border-white/10 dark:bg-white/5 dark:text-white md:col-span-2"
                placeholder="Charan"
                value={charan}
                onChange={(event) => setCharan(event.target.value)}
              />
            </div>
            <div className="grid gap-4 lg:grid-cols-[1fr_0.95fr]">
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {horoscopeChartHouseKeys.map((houseKey, index) => (
                  <label key={houseKey} className="space-y-1">
                    <span className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                      House {index + 1}
                    </span>
                    <input
                      className="w-full rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-brand-300 dark:border-white/10 dark:bg-white/5 dark:text-white"
                      placeholder={`Value for H${index + 1}`}
                      value={chartValues[houseKey] ?? ""}
                      onChange={(event) =>
                        updateChartValue(houseKey, event.target.value)
                      }
                    />
                  </label>
                ))}
              </div>
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                  Chart preview
                </p>
                <HoroscopeChart chart={previewChart} />
                <p className="text-xs text-slate-400">
                  Enter each house directly here.
                </p>
              </div>
            </div>
            </>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Horoscope details are optional. Turn this on if you want to share them.
              </p>
            )}
            <div className="pt-4">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                Partner preferences
              </p>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <ComboField
                label="Preferred age range"
                listId="preferred-age-range-options"
                value={preferredAgeRange}
                options={AGE_RANGE_OPTIONS}
                error={fieldErrors.preferredAgeRange}
                onChange={setPreferredAgeRange}
              />
              <ComboField
                label="Religion / community preference"
                listId="religion-community-options"
                value={religionCommunity}
                options={[...RELIGION_OPTIONS, ...COMMUNITY_OPTIONS]}
                error={fieldErrors.religionCommunity}
                onChange={setReligionCommunity}
              />
              <ComboField
                label="Caste preference"
                listId="caste-preference-options"
                value={castePreference}
                options={COMMUNITY_OPTIONS}
                error={fieldErrors.castePreference}
                onChange={setCastePreference}
              />
              <ComboField
                label="Sub-caste preference"
                listId="sub-caste-preference-options"
                value={subCastePreference}
                options={COMMUNITY_OPTIONS}
                error={fieldErrors.subCastePreference}
                onChange={setSubCastePreference}
              />
              <ComboField
                label="Location preference"
                listId="location-preference-options"
                value={locationPreference}
                options={CITY_OPTIONS}
                error={fieldErrors.locationPreference}
                onChange={setLocationPreference}
                className="md:col-span-2"
              />
            </div>
            <div>
              <textarea
                className={`w-full rounded-2xl border bg-white/80 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-brand-300 dark:bg-white/5 dark:text-white ${
                  fieldErrors.expectations ? 'border-red-300' : 'border-slate-200 dark:border-white/10'
                }`}
                rows={4}
                placeholder="Expectations"
                value={expectations}
                onChange={(event) =>
                  setExpectations(event.target.value)
                }
              />
              {fieldErrors.expectations && (
                <p className="mt-1 text-sm text-red-500">{fieldErrors.expectations}</p>
              )}
            </div>
            {error ? <p className="text-sm text-red-500">{error}</p> : null}
            {success ? (
              <p className="text-sm text-green-600">{success}</p>
            ) : null}
            <Button
              type="submit"
              disabled={loading || uploading}
              className="w-full"
            >
              {uploading
                ? "Uploading photos..."
                : loading
                ? "Saving..."
                : "Save changes"}
            </Button>

            {/* ── Delete Account Section ──────────────────────────────────────── */}
            <div className="mt-10 border-t border-rose-200 pt-6 dark:border-rose-800/30">
              {showDeleteConfirm ? (
                <div className="space-y-4 rounded-2xl border border-red-300 bg-red-50/80 p-5 dark:border-red-700/30 dark:bg-red-900/10">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-100 text-lg dark:bg-red-900/30">
                      ⚠
                    </span>
                    <div>
                      <p className="font-semibold text-red-800 dark:text-red-200">
                        Are you sure you want to delete your account?
                      </p>
                      <p className="mt-1 text-sm text-red-700 dark:text-red-300">
                        Your profile will be hidden immediately and permanently deleted
                        after 5 days. You can log back in during the grace period to
                        revive your account.
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => setShowDeleteConfirm(false)}
                      className="flex-1"
                    >
                      Keep Account
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={handleDeleteRequest}
                      disabled={deleteLoading}
                      className="flex-1 border-red-300 bg-red-600 text-white hover:bg-red-700 dark:border-red-700"
                    >
                      {deleteLoading ? "Processing..." : "Delete My Account"}
                    </Button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-transparent px-4 py-3 text-sm font-medium text-red-500 transition hover:border-red-200 hover:bg-red-50 dark:text-red-400 dark:hover:border-red-800/30 dark:hover:bg-red-900/10"
                >
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.5}
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
                    />
                  </svg>
                  Delete Account
                </button>
              )}
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
