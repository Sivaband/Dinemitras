param(
    [string]$PrinterName,
    [string]$FilePath
)

if (-not $FilePath -or -not (Test-Path $FilePath)) {
    Write-Error "File path is required and must exist."
    Exit 1
}

# Resolve default printer if not specified
if (-not $PrinterName -or $PrinterName -eq "") {
    $Printer = Get-CimInstance Win32_Printer -Filter "Default = true"
    if ($Printer) {
        $PrinterName = $Printer.Name
    } else {
        $Printer = Get-WmiObject Win32_Printer | Where-Object {$_.Default -eq $true}
        if ($Printer) {
            $PrinterName = $Printer.Name
        }
    }
}

if (-not $PrinterName -or $PrinterName -eq "") {
    Write-Error "No default printer found and no printer name specified."
    Exit 1
}

$code = @"
using System;
using System.Runtime.InteropServices;

public class RawPrinterHelper {
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Ansi)]
    public class DOCINFOA {
        [MarshalAs(UnmanagedType.LPStr)]
        public string pDocName;
        [MarshalAs(UnmanagedType.LPStr)]
        public string pOutputFile;
        [MarshalAs(UnmanagedType.LPStr)]
        public string pDataType;
    }

    [DllImport("winspool.Drv", EntryPoint = "OpenPrinterA", SetLastError = true, CharSet = CharSet.Ansi)]
    public static extern bool OpenPrinter(string szPrinter, out IntPtr hPrinter, IntPtr pd);

    [DllImport("winspool.Drv", EntryPoint = "StartDocPrinterA", SetLastError = true, CharSet = CharSet.Ansi)]
    public static extern bool StartDocPrinter(IntPtr hPrinter, Int32 level, [In, MarshalAs(UnmanagedType.LPStruct)] DOCINFOA di);

    [DllImport("winspool.Drv", EntryPoint = "StartPagePrinter", SetLastError = true)]
    public static extern bool StartPagePrinter(IntPtr hPrinter);

    [DllImport("winspool.Drv", EntryPoint = "WritePrinter", SetLastError = true)]
    public static extern bool WritePrinter(IntPtr hPrinter, IntPtr pBytes, Int32 dwCount, out Int32 dwWritten);

    [DllImport("winspool.Drv", EntryPoint = "EndPagePrinter", SetLastError = true)]
    public static extern bool EndPagePrinter(IntPtr hPrinter);

    [DllImport("winspool.Drv", EntryPoint = "EndDocPrinter", SetLastError = true)]
    public static extern bool EndDocPrinter(IntPtr hPrinter);

    [DllImport("winspool.Drv", EntryPoint = "ClosePrinter", SetLastError = true)]
    public static extern bool ClosePrinter(IntPtr hPrinter);
}
"@

try {
    Add-Type -TypeDefinition $code -ErrorAction SilentlyContinue
} catch {
    # Type already loaded in this process session
}

function Send-RawBytesToPrinter {
    param(
        [string]$Printer,
        [byte[]]$Bytes
    )

    $hPrinter = [IntPtr]::Zero
    if (-not [RawPrinterHelper]::OpenPrinter($Printer, [ref]$hPrinter, [IntPtr]::Zero)) {
        throw "Failed to open printer '$Printer'"
    }

    $di = New-Object RawPrinterHelper+DOCINFOA
    $di.pDocName = "DineMitras Raw Receipt"
    $di.pDataType = "RAW"

    if ([RawPrinterHelper]::StartDocPrinter($hPrinter, 1, $di)) {
        if ([RawPrinterHelper]::StartPagePrinter($hPrinter)) {
            $pBytes = [Marshal]::AllocCoTaskMem($Bytes.Length)
            [Marshal]::Copy($Bytes, 0, $pBytes, $Bytes.Length)
            
            $dwWritten = 0
            $success = [RawPrinterHelper]::WritePrinter($hPrinter, $pBytes, $Bytes.Length, [ref]$dwWritten)
            
            [Marshal]::FreeCoTaskMem($pBytes)
            $null = [RawPrinterHelper]::EndPagePrinter($hPrinter)
            $null = [RawPrinterHelper]::EndDocPrinter($hPrinter)
            
            if (-not $success) {
                throw "WritePrinter failed"
            }
        } else {
            $null = [RawPrinterHelper]::EndDocPrinter($hPrinter)
            throw "StartPagePrinter failed"
        }
    } else {
        throw "StartDocPrinter failed"
    }
    
    $null = [RawPrinterHelper]::ClosePrinter($hPrinter)
}

try {
    $Bytes = [System.IO.File]::ReadAllBytes($FilePath)
    Send-RawBytesToPrinter -Printer $PrinterName -Bytes $Bytes
    Write-Output "Successfully printed raw job to $PrinterName"
} catch {
    Write-Error "Printing failed: $_"
    Exit 1
}
