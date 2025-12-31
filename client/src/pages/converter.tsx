import { useState, useCallback, useRef } from "react";
import {
  Box,
  Container,
  Typography,
  Paper,
  Button,
  LinearProgress,
  Snackbar,
  Alert,
  IconButton,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemSecondaryAction,
  useTheme,
  useMediaQuery,
  Fade,
} from "@mui/material";
import {
  CloudUpload,
  InsertDriveFile,
  Delete,
  Transform,
  Refresh,
  CheckCircle,
  Error as ErrorIcon,
  FileDownload,
} from "@mui/icons-material";
import { apiRequest } from "@/lib/queryClient";

interface UploadedFile {
  file: File;
  name: string;
  size: number;
}

interface ConversionState {
  isConverting: boolean;
  progress: number;
  status: string;
}

interface SnackbarState {
  open: boolean;
  message: string;
  severity: "success" | "error" | "info" | "warning";
}

export default function ConverterPage() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [uploadedFile, setUploadedFile] = useState<UploadedFile | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [conversion, setConversion] = useState<ConversionState>({
    isConverting: false,
    progress: 0,
    status: "",
  });
  const [snackbar, setSnackbar] = useState<SnackbarState>({
    open: false,
    message: "",
    severity: "info",
  });

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return "0 바이트";
    const k = 1024;
    const sizes = ["바이트", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      const file = files[0];
      if (
        file.name.endsWith(".xlsx") ||
        file.name.endsWith(".xls")
      ) {
        setUploadedFile({
          file,
          name: file.name,
          size: file.size,
        });
        setSnackbar({
          open: true,
          message: "파일이 업로드되었습니다",
          severity: "success",
        });
      } else {
        setSnackbar({
          open: true,
          message: "엑셀 파일(.xlsx, .xls)만 업로드 가능합니다",
          severity: "error",
        });
      }
    }
  }, []);

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (files && files.length > 0) {
        const file = files[0];
        if (
          file.name.endsWith(".xlsx") ||
          file.name.endsWith(".xls")
        ) {
          setUploadedFile({
            file,
            name: file.name,
            size: file.size,
          });
          setSnackbar({
            open: true,
            message: "파일이 업로드되었습니다",
            severity: "success",
          });
        } else {
          setSnackbar({
            open: true,
            message: "엑셀 파일(.xlsx, .xls)만 업로드 가능합니다",
            severity: "error",
          });
        }
      }
    },
    []
  );

  const handleRemoveFile = useCallback(() => {
    setUploadedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, []);

  const handleConvert = async () => {
    if (!uploadedFile) return;

    setConversion({
      isConverting: true,
      progress: 10,
      status: "파일 업로드 중...",
    });

    try {
      const formData = new FormData();
      formData.append("file", uploadedFile.file);

      setConversion({
        isConverting: true,
        progress: 30,
        status: "파일 분석 중...",
      });

      const response = await fetch("/api/convert", {
        method: "POST",
        body: formData,
      });

      setConversion({
        isConverting: true,
        progress: 70,
        status: "파일 변환 중...",
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "변환에 실패했습니다");
      }

      const result = await response.json();

      setConversion({
        isConverting: true,
        progress: 90,
        status: "파일 다운로드 준비 중...",
      });

      const byteCharacters = atob(result.buffer);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = result.filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      setConversion({
        isConverting: false,
        progress: 100,
        status: "완료",
      });

      setSnackbar({
        open: true,
        message: `변환 완료! ${result.filename}`,
        severity: "success",
      });
    } catch (error) {
      setConversion({
        isConverting: false,
        progress: 0,
        status: "",
      });
      setSnackbar({
        open: true,
        message:
          error instanceof Error ? error.message : "변환에 실패했습니다",
        severity: "error",
      });
    }
  };

  const handleRefresh = () => {
    setUploadedFile(null);
    setConversion({
      isConverting: false,
      progress: 0,
      status: "",
    });
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    setSnackbar({
      open: true,
      message: "초기화되었습니다",
      severity: "info",
    });
  };

  const handleCloseSnackbar = () => {
    setSnackbar((prev) => ({ ...prev, open: false }));
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        bgcolor: "background.default",
        py: { xs: 3, sm: 6 },
        px: { xs: 2, sm: 4 },
      }}
    >
      <Container maxWidth="md">
        <Box sx={{ textAlign: "center", mb: { xs: 4, sm: 6 } }}>
          <Typography
            variant="h4"
            component="h1"
            sx={{
              fontWeight: 500,
              color: "text.primary",
              mb: 1.5,
              fontSize: { xs: "1.75rem", sm: "2.125rem" },
            }}
            data-testid="text-page-title"
          >
            근태 파일 변환기
          </Typography>
          <Typography
            variant="body1"
            sx={{
              color: "text.secondary",
              maxWidth: 480,
              mx: "auto",
            }}
            data-testid="text-page-subtitle"
          >
            로얄지문파일을 한결양식파일 형식으로 변환합니다
          </Typography>
        </Box>

        <Paper
          elevation={1}
          sx={{
            p: { xs: 3, sm: 4 },
            borderRadius: 2,
            bgcolor: "background.paper",
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls"
            onChange={handleFileSelect}
            style={{ display: "none" }}
            data-testid="input-file-upload"
          />

          <Paper
            variant="outlined"
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            sx={{
              minHeight: { xs: 240, sm: 320 },
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              border: "2px dashed",
              borderColor: isDragOver ? "primary.main" : "divider",
              bgcolor: isDragOver ? "action.hover" : "transparent",
              borderRadius: 2,
              transition: "all 0.2s ease-in-out",
              "&:hover": {
                borderColor: "primary.light",
                bgcolor: "action.hover",
              },
            }}
            data-testid="dropzone-file-upload"
          >
            <CloudUpload
              sx={{
                fontSize: 48,
                color: isDragOver ? "primary.main" : "text.secondary",
                mb: 2,
              }}
            />
            <Typography
              variant="body1"
              sx={{ color: "text.secondary", textAlign: "center", px: 2 }}
            >
              드래그 앤 드롭 또는 클릭하여 파일 선택
            </Typography>
            <Typography
              variant="body2"
              sx={{ color: "text.disabled", mt: 1 }}
            >
              지원 형식: .xlsx, .xls
            </Typography>
          </Paper>

          {uploadedFile && (
            <Fade in>
              <List sx={{ mt: 2 }}>
                <ListItem
                  sx={{
                    bgcolor: "action.hover",
                    borderRadius: 1,
                    border: "1px solid",
                    borderColor: "divider",
                  }}
                  data-testid={`file-item-${uploadedFile.name}`}
                >
                  <ListItemIcon>
                    <InsertDriveFile color="primary" />
                  </ListItemIcon>
                  <ListItemText
                    primary={uploadedFile.name}
                    secondary={formatFileSize(uploadedFile.size)}
                    primaryTypographyProps={{
                      noWrap: true,
                      sx: { maxWidth: { xs: 150, sm: 400 } },
                    }}
                  />
                  <ListItemSecondaryAction>
                    <IconButton
                      edge="end"
                      aria-label="삭제"
                      onClick={handleRemoveFile}
                      disabled={conversion.isConverting}
                      data-testid="button-remove-file"
                    >
                      <Delete />
                    </IconButton>
                  </ListItemSecondaryAction>
                </ListItem>
              </List>
            </Fade>
          )}

          <Box
            sx={{
              mt: 3,
              display: "flex",
              flexDirection: { xs: "column", sm: "row" },
              gap: 2,
              justifyContent: "flex-end",
            }}
          >
            <Button
              variant="outlined"
              startIcon={<Refresh />}
              onClick={handleRefresh}
              disabled={conversion.isConverting}
              sx={{
                minWidth: 120,
                height: 48,
                order: { xs: 2, sm: 1 },
              }}
              data-testid="button-refresh"
            >
              새로고침
            </Button>
            <Button
              variant="contained"
              startIcon={
                conversion.isConverting ? undefined : <Transform />
              }
              onClick={handleConvert}
              disabled={!uploadedFile || conversion.isConverting}
              sx={{
                minWidth: 120,
                height: 48,
                order: { xs: 1, sm: 2 },
              }}
              data-testid="button-convert"
            >
              {conversion.isConverting ? "변환 중..." : "변환하기"}
            </Button>
          </Box>

          {conversion.isConverting && (
            <Fade in>
              <Box sx={{ mt: 3 }}>
                <LinearProgress
                  variant="determinate"
                  value={conversion.progress}
                  sx={{ height: 6, borderRadius: 3 }}
                  data-testid="progress-conversion"
                />
                <Typography
                  variant="body2"
                  sx={{ color: "text.secondary", mt: 1, textAlign: "center" }}
                  data-testid="text-conversion-status"
                >
                  {conversion.status}
                </Typography>
              </Box>
            </Fade>
          )}
        </Paper>

        <Paper
          elevation={0}
          sx={{
            mt: 4,
            p: 3,
            bgcolor: "action.hover",
            borderRadius: 2,
          }}
        >
          <Typography variant="h6" sx={{ mb: 2, fontWeight: 500 }}>
            사용 방법
          </Typography>
          <Box component="ol" sx={{ pl: 2.5, m: 0 }}>
            <Typography component="li" variant="body2" sx={{ mb: 1 }}>
              로얄지문파일(.xlsx)을 업로드합니다
            </Typography>
            <Typography component="li" variant="body2" sx={{ mb: 1 }}>
              "변환하기" 버튼을 클릭합니다
            </Typography>
            <Typography component="li" variant="body2" sx={{ mb: 1 }}>
              변환된 한결양식파일이 자동으로 다운로드됩니다
            </Typography>
            <Typography component="li" variant="body2">
              파일명: YYYY-MM-한결근태.xlsx
            </Typography>
          </Box>
        </Paper>
      </Container>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={snackbar.severity === "error" ? null : 6000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: isMobile ? "center" : "left",
        }}
      >
        <Alert
          onClose={handleCloseSnackbar}
          severity={snackbar.severity}
          variant="filled"
          icon={
            snackbar.severity === "success" ? (
              <CheckCircle />
            ) : snackbar.severity === "error" ? (
              <ErrorIcon />
            ) : undefined
          }
          data-testid="alert-snackbar"
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
