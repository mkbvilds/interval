"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { deleteProfile, saveProfile } from "@/lib/actions/viewer";
import Avatar, { AVATAR_COUNT } from "./Avatar";

type Initial = { id?: string; name: string; avatar: number; isKids: boolean };

export default function ProfileForm({ initial, canDelete }: { initial: Initial; canDelete: boolean }) {
  const [state, action, pending] = useActionState(saveProfile, undefined);
  const [avatar, setAvatar] = useState(initial.avatar);
  const [picking, setPicking] = useState(false);

  return (
    <div className="w-full max-w-2xl">
      <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">{initial.id ? "Edit Profile" : "Add Profile"}</h1>
      {!initial.id && <p className="mt-2 text-fg-2">Add a profile for another person watching Interval.</p>}

      <form action={action} className="mt-6 border-y border-line py-8">
        {initial.id && <input type="hidden" name="id" value={initial.id} />}
        <input type="hidden" name="avatar" value={avatar} />
        <div className="flex flex-col gap-6 sm:flex-row">
          <button
            type="button"
            onClick={() => setPicking((p) => !p)}
            aria-label="Choose an avatar"
            className="group relative h-28 w-28 shrink-0 self-start sm:h-32 sm:w-32"
          >
            <Avatar index={avatar} className="h-full w-full rounded-md" />
            <span className="absolute inset-x-0 bottom-0 bg-black/60 py-1 text-xs font-semibold opacity-0 transition group-hover:opacity-100">
              Change
            </span>
          </button>
          <div className="flex-1 space-y-6">
            <input
              name="name"
              defaultValue={initial.name}
              placeholder="Name"
              aria-label="Profile name"
              maxLength={20}
              required
              autoFocus
              className="h-12 w-full bg-bg-4 px-4 text-lg focus:outline-2 focus:outline-white"
            />
            {picking && (
              <div className="grid grid-cols-6 gap-2">
                {Array.from({ length: AVATAR_COUNT }, (_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      setAvatar(i);
                      setPicking(false);
                    }}
                    aria-label={`Avatar ${i + 1}`}
                    aria-pressed={avatar === i}
                    className={`rounded-md ${avatar === i ? "ring-2 ring-white ring-offset-2 ring-offset-bg" : ""}`}
                  >
                    <Avatar index={i} className="aspect-square w-full rounded-md transition hover:scale-105" />
                  </button>
                ))}
              </div>
            )}
            <label className="flex cursor-pointer items-center gap-4">
              <input type="checkbox" name="isKids" defaultChecked={initial.isKids} className="peer sr-only" />
              <span className="relative h-7 w-12 rounded-full bg-bg-4 transition peer-checked:bg-accent after:absolute after:top-1 after:left-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" />
              <span>
                <span className="block font-semibold">Kids profile</span>
                <span className="text-sm text-muted">Only shows titles rated G and PG.</span>
              </span>
            </label>
            {state?.error && <p role="alert" className="text-sm text-accent-2">{state.error}</p>}
          </div>
        </div>
        <div className="mt-10 flex flex-wrap gap-4">
          <button disabled={pending} className="bg-white px-7 py-2.5 font-semibold text-black hover:bg-accent hover:text-white disabled:opacity-60">
            {pending ? "Saving…" : "Save"}
          </button>
          <Link href="/profiles?manage=1" className="border border-muted px-7 py-2.5 font-semibold text-muted hover:border-white hover:text-fg">
            Cancel
          </Link>
          {initial.id && canDelete && (
            <button
              type="submit"
              formAction={deleteProfile.bind(null, initial.id)}
              formNoValidate
              onClick={(e) => !confirm(`Delete ${initial.name}? Their list and history will be lost.`) && e.preventDefault()}
              className="border border-muted px-7 py-2.5 font-semibold text-muted hover:border-accent hover:text-accent"
            >
              Delete Profile
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
