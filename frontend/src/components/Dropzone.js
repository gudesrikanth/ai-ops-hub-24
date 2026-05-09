import React, { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, FileText, X } from "lucide-react";

const DEFAULT_ACCEPT = {
  "application/pdf": [".pdf"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
  "text/plain": [".txt", ".md"],
};

export default function Dropzone({
  onFile,
  accept = DEFAULT_ACCEPT,
  multiple = false,
  testId = "dropzone",
  hint = "PDF, DOCX, TXT — max 10 MB",
}) {
  const [files, setFiles] = useState([]);

  const onDrop = useCallback((accepted) => {
    setFiles(accepted);
    if (accepted && accepted.length) {
      onFile && onFile(multiple ? accepted : accepted[0]);
    }
  }, [onFile, multiple]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, accept, multiple });

  const remove = useCallback(() => {
    setFiles([]);
    onFile && onFile(null);
  }, [onFile]);

  return (
    <div
      {...getRootProps()}
      data-testid={testId}
      className={`relative flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed bg-[hsl(var(--surface-1))] p-6 text-sm text-muted-foreground cursor-pointer transition-[border-color,color,background-color] duration-150 ${
        isDragActive ? "border-primary bg-accent/30 text-foreground" : "hover:border-primary/60 hover:text-foreground"
      }`}
    >
      <input {...getInputProps()} />
      {files.length === 0 ? (
        <>
          <div className="grid h-10 w-10 place-items-center rounded-lg bg-secondary text-foreground">
            <Upload className="h-4 w-4" />
          </div>
          <div className="text-sm font-medium text-foreground">Drop file here, or click to browse</div>
          <div className="text-xs">{hint}</div>
        </>
      ) : (
        <div className="flex items-center gap-2 text-foreground">
          <FileText className="h-4 w-4" />
          <span className="text-sm font-medium">{files[0].name}</span>
          <span className="text-xs text-muted-foreground">({Math.round(files[0].size / 1024)} KB)</span>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); remove(); }}
            className="ml-2 rounded p-1 hover:bg-accent"
            aria-label="Remove file"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
