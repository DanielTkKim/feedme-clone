"use client";

import { useRouter } from "next/navigation";

import { DeleteArticleButton } from "@/components/delete-article-button";

/** 상세 화면의 삭제. 지우면 목록으로 이동한다. */
export function DeleteAndLeave({ id }: { id: string }) {
  const router = useRouter();
  return (
    <DeleteArticleButton
      id={id}
      onDeleted={() => {
        router.push("/saved");
        router.refresh();
      }}
    />
  );
}
