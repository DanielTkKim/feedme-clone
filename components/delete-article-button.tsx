"use client";

import { Trash2Icon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

type Props = { id: string; onDeleted: () => void };

/** 확인 창을 거쳐 저장한 글 하나를 지운다. 지운 뒤의 화면 처리는 호출한 쪽이 정한다. */
export function DeleteArticleButton({ id, onDeleted }: Props) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  async function remove() {
    setPending(true);
    const { error } = await createClient().from("saved_articles").delete().eq("id", id);
    setPending(false);
    setOpen(false);
    if (error) {
      toast.error("삭제하지 못했습니다. 잠시 후 다시 시도하세요.");
      return;
    }
    toast.success("삭제했습니다");
    onDeleted();
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={<Button variant="outline" size="sm" />}>
        <Trash2Icon data-icon="inline-start" />
        삭제
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>이 글을 삭제할까요? 되돌릴 수 없습니다.</AlertDialogTitle>
          <AlertDialogDescription>저장한 제목과 본문이 함께 지워집니다.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>취소</AlertDialogCancel>
          <AlertDialogAction variant="destructive" disabled={pending} onClick={remove}>
            삭제하기
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
