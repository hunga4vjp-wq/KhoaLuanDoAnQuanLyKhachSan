param(
    [string]$SourceDocx = "Bao_Cao_Khoa_Luan_QLKS.docx",
    [string]$OutputDocx = "Bao_Cao_Khoa_Luan_QLKS_working.docx"
)

$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$workspace = Split-Path -Parent $PSScriptRoot
$sourcePath = Join-Path $workspace $SourceDocx
$outputPath = Join-Path $workspace $OutputDocx
$tempRoot = Join-Path $workspace "artifacts\report_work"
$extractPath = Join-Path $tempRoot "unzipped"

if (Test-Path $tempRoot) {
    Remove-Item -LiteralPath $tempRoot -Recurse -Force
}

New-Item -ItemType Directory -Path $extractPath -Force | Out-Null
Copy-Item -LiteralPath $sourcePath -Destination $outputPath -Force

$zipPath = Join-Path $tempRoot "report.zip"
Copy-Item -LiteralPath $outputPath -Destination $zipPath -Force
[System.IO.Compression.ZipFile]::ExtractToDirectory($zipPath, $extractPath)

$docXmlPath = Join-Path $extractPath "word\document.xml"
$relsPath = Join-Path $extractPath "word\_rels\document.xml.rels"
$mediaPath = Join-Path $extractPath "word\media"

$doc = New-Object System.Xml.XmlDocument
$doc.PreserveWhitespace = $true
$doc.Load($docXmlPath)
$nsUri = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
$relNsUri = "http://schemas.openxmlformats.org/package/2006/relationships"
$xmlNs = New-Object System.Xml.XmlNamespaceManager($doc.NameTable)
$xmlNs.AddNamespace("w", $nsUri)

$body = $doc.SelectSingleNode("//w:body", $xmlNs)
$originalChildren = @($body.ChildNodes)
$coverNodes = New-Object System.Collections.Generic.List[System.Xml.XmlNode]
$sectionProps = $null
$seenBodyHeading = $false

foreach ($child in $originalChildren) {
    if ($child.LocalName -eq "sectPr") {
        $sectionProps = $child.CloneNode($true)
        continue
    }

    if ($child.LocalName -ne "p") {
        continue
    }

    $styleNode = $child.SelectSingleNode("w:pPr/w:pStyle", $xmlNs)
    if ($styleNode -ne $null) {
        $styleVal = $styleNode.GetAttribute("val", $nsUri)
        if ($styleVal -match "^Heading[1-6]$") {
            $seenBodyHeading = $true
        }
    }

    if (-not $seenBodyHeading) {
        $coverNodes.Add($child.CloneNode($true)) | Out-Null
    }
}

while ($body.HasChildNodes) {
    $body.RemoveChild($body.FirstChild) | Out-Null
}

foreach ($node in $coverNodes) {
    $body.AppendChild($node) | Out-Null
}

function New-Paragraph {
    param(
        [xml]$Document,
        [string]$Style,
        [string]$Text = "",
        [switch]$PageBreakBefore
    )

    $p = $Document.CreateElement("w", "p", $nsUri)
    $pPr = $Document.CreateElement("w", "pPr", $nsUri)
    $pStyle = $Document.CreateElement("w", "pStyle", $nsUri)
    [void]$pStyle.SetAttribute("val", $nsUri, $Style)
    $pPr.AppendChild($pStyle) | Out-Null

    if ($PageBreakBefore) {
        $pageBreak = $Document.CreateElement("w", "pageBreakBefore", $nsUri)
        $pPr.AppendChild($pageBreak) | Out-Null
    }

    $p.AppendChild($pPr) | Out-Null

    if ($Text -ne "") {
        $r = $Document.CreateElement("w", "r", $nsUri)
        $t = $Document.CreateElement("w", "t", $nsUri)
        if ($Text.StartsWith(" ") -or $Text.EndsWith(" ")) {
            $spaceAttr = $Document.CreateAttribute("xml", "space", "http://www.w3.org/XML/1998/namespace")
            $spaceAttr.Value = "preserve"
            [void]$t.Attributes.Append($spaceAttr)
        }
        $t.InnerText = $Text
        $r.AppendChild($t) | Out-Null
        $p.AppendChild($r) | Out-Null
    }

    return $p
}

function New-FieldParagraph {
    param(
        [xml]$Document,
        [string]$Title,
        [string]$Instruction,
        [string]$TitleStyle = "Heading1",
        [switch]$PageBreakBefore
    )

    $nodes = New-Object System.Collections.ArrayList
    [void]$nodes.Add((New-Paragraph -Document $Document -Style $TitleStyle -Text $Title -PageBreakBefore:$PageBreakBefore))

    $p = $Document.CreateElement("w", "p", $nsUri)

    $r1 = $Document.CreateElement("w", "r", $nsUri)
    $fldBegin = $Document.CreateElement("w", "fldChar", $nsUri)
    [void]$fldBegin.SetAttribute("fldCharType", $nsUri, "begin")
    $r1.AppendChild($fldBegin) | Out-Null
    $p.AppendChild($r1) | Out-Null

    $r2 = $Document.CreateElement("w", "r", $nsUri)
    $instr = $Document.CreateElement("w", "instrText", $nsUri)
    $spaceAttr = $Document.CreateAttribute("xml", "space", "http://www.w3.org/XML/1998/namespace")
    $spaceAttr.Value = "preserve"
    [void]$instr.Attributes.Append($spaceAttr)
    $instr.InnerText = " $Instruction "
    $r2.AppendChild($instr) | Out-Null
    $p.AppendChild($r2) | Out-Null

    $r3 = $Document.CreateElement("w", "r", $nsUri)
    $fldSeparate = $Document.CreateElement("w", "fldChar", $nsUri)
    [void]$fldSeparate.SetAttribute("fldCharType", $nsUri, "separate")
    $r3.AppendChild($fldSeparate) | Out-Null
    $p.AppendChild($r3) | Out-Null

    $r4 = $Document.CreateElement("w", "r", $nsUri)
    $t = $Document.CreateElement("w", "t", $nsUri)
    $t.InnerText = "Cap nhat truong nay trong Word"
    $r4.AppendChild($t) | Out-Null
    $p.AppendChild($r4) | Out-Null

    $r5 = $Document.CreateElement("w", "r", $nsUri)
    $fldEnd = $Document.CreateElement("w", "fldChar", $nsUri)
    [void]$fldEnd.SetAttribute("fldCharType", $nsUri, "end")
    $r5.AppendChild($fldEnd) | Out-Null
    $p.AppendChild($r5) | Out-Null

    [void]$nodes.Add($p)
    return $nodes
}

$outline = @(
    @{ Style = "Heading1"; Text = "LỜI CẢM ƠN"; PageBreak = $true },
    @{ Style = "Heading1"; Text = "PHẦN MỞ ĐẦU"; PageBreak = $true },
    @{ Style = "Heading2"; Text = "1. Lý do chọn đề tài" },
    @{ Style = "Heading2"; Text = "2. Mục tiêu nghiên cứu" },
    @{ Style = "Heading2"; Text = "3. Phạm vi và đối tượng nghiên cứu" },
    @{ Style = "Heading2"; Text = "4. Phương pháp thực hiện" },
    @{ Style = "Heading2"; Text = "5. Cấu trúc báo cáo" },
    @{ Style = "Heading1"; Text = "Chương 1. TỔNG QUAN ĐỀ TÀI VÀ CÁC CÔNG NGHỆ SỬ DỤNG"; PageBreak = $true },
    @{ Style = "Heading2"; Text = "1.1. Bài toán quản lý khách sạn" },
    @{ Style = "Heading3"; Text = "1.1.1. Bối cảnh bài toán" },
    @{ Style = "Heading3"; Text = "1.1.2. Mục tiêu của hệ thống" },
    @{ Style = "Heading3"; Text = "1.1.3. Yêu cầu chức năng tổng quát" },
    @{ Style = "Heading2"; Text = "1.2. Kiến trúc tổng thể hệ thống" },
    @{ Style = "Heading2"; Text = "1.3. Công nghệ sử dụng" },
    @{ Style = "Heading3"; Text = "1.3.1. .NET 8" },
    @{ Style = "Heading3"; Text = "1.3.2. ASP.NET Core Web API" },
    @{ Style = "Heading3"; Text = "1.3.3. ASP.NET Core MVC" },
    @{ Style = "Heading3"; Text = "1.3.4. Entity Framework Core" },
    @{ Style = "Heading3"; Text = "1.3.5. SQL Server" },
    @{ Style = "Heading3"; Text = "1.3.6. JWT Authentication và SignalR" },
    @{ Style = "Heading2"; Text = "1.4. Tiểu kết chương 1" },
    @{ Style = "Heading1"; Text = "Chương 2. PHÂN TÍCH, THIẾT KẾ VÀ CÀI ĐẶT HỆ THỐNG"; PageBreak = $true },
    @{ Style = "Heading2"; Text = "2.1. Phân tích nghiệp vụ hệ thống" },
    @{ Style = "Heading3"; Text = "2.1.1. Tác nhân của hệ thống" },
    @{ Style = "Heading3"; Text = "2.1.2. Use Case Diagram" },
    @{ Style = "Heading3"; Text = "2.1.3. Đặc tả chức năng" },
    @{ Style = "Heading3"; Text = "2.1.4. Activity Diagram" },
    @{ Style = "Heading3"; Text = "2.1.5. Sequence Diagram" },
    @{ Style = "Heading2"; Text = "2.2. Thiết kế cơ sở dữ liệu" },
    @{ Style = "Heading3"; Text = "2.2.1. ERD Database" },
    @{ Style = "Heading3"; Text = "2.2.2. Mô tả các bảng dữ liệu chính" },
    @{ Style = "Heading2"; Text = "2.3. Cài đặt hệ thống" },
    @{ Style = "Heading3"; Text = "2.3.1. Cấu trúc solution" },
    @{ Style = "Heading3"; Text = "2.3.2. Cài đặt API" },
    @{ Style = "Heading3"; Text = "2.3.3. Cài đặt WebApp Admin" },
    @{ Style = "Heading3"; Text = "2.3.4. Cài đặt WebApp Client" },
    @{ Style = "Heading3"; Text = "2.3.5. Đánh giá kết quả đạt được" },
    @{ Style = "Heading2"; Text = "2.4. Tiểu kết chương 2" },
    @{ Style = "Heading1"; Text = "KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN"; PageBreak = $true },
    @{ Style = "Heading2"; Text = "1. Kết luận" },
    @{ Style = "Heading2"; Text = "2. Hạn chế" },
    @{ Style = "Heading2"; Text = "3. Hướng phát triển" },
    @{ Style = "Heading1"; Text = "TÀI LIỆU THAM KHẢO"; PageBreak = $true }
)

$tocNodes = New-FieldParagraph -Document $doc -Title "MỤC LỤC" -Instruction 'TOC \o "1-3" \h \z \u' -PageBreakBefore
foreach ($node in $tocNodes) {
    $body.AppendChild($node) | Out-Null
}

$figureNodes = New-FieldParagraph -Document $doc -Title "DANH MỤC CÁC HÌNH ẢNH" -Instruction 'TOC \h \z \c "Hình"' -PageBreakBefore
foreach ($node in $figureNodes) {
    $body.AppendChild($node) | Out-Null
}

$tableNodes = New-FieldParagraph -Document $doc -Title "DANH MỤC BẢNG" -Instruction 'TOC \h \z \c "Bảng"' -PageBreakBefore
foreach ($node in $tableNodes) {
    $body.AppendChild($node) | Out-Null
}

foreach ($item in $outline) {
    $body.AppendChild((New-Paragraph -Document $doc -Style $item.Style -Text $item.Text -PageBreakBefore:([bool]$item.PageBreak))) | Out-Null
}

if ($sectionProps -ne $null) {
    $body.AppendChild($sectionProps) | Out-Null
}

$doc.Save($docXmlPath)

if (Test-Path $relsPath) {
    $rels = New-Object System.Xml.XmlDocument
    $rels.PreserveWhitespace = $true
    $rels.Load($relsPath)
    $relNodes = @($rels.Relationships.Relationship)
    foreach ($rel in $relNodes) {
        if ($rel.Type -like "*/image") {
            $rels.Relationships.RemoveChild($rel) | Out-Null
        }
    }
    $rels.Save($relsPath)
}

if (Test-Path $mediaPath) {
    Get-ChildItem -LiteralPath $mediaPath -File | Remove-Item -Force
}

Remove-Item -LiteralPath $zipPath -Force
if (Test-Path $outputPath) {
    Remove-Item -LiteralPath $outputPath -Force
}
[System.IO.Compression.ZipFile]::CreateFromDirectory($extractPath, $zipPath)
Move-Item -LiteralPath $zipPath -Destination $outputPath -Force

Write-Host "Created working report:" $outputPath
