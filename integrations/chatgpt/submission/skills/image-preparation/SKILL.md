---
name: image-preparation
description: Open ToolVines local image preparation for ordinary non-sensitive JPEG, PNG and WebP images, fixed pixel dimensions, cropping, conversion and byte caps.
---

Select a ToolVines image tool matching the user's requested transformation. Use integer pixel dimensions and integer maximum **bytes**. If the user specifies KB without defining units, ask which exact limit the receiving service uses, or use the stricter decimal limit (1 KB = 1000 bytes) and state it.

Never ask for a government-issued identification document, payment-card data, protected health information, passwords, or authentication secrets. Do not pass images or their contents to a tool. The tool opens an interactive editor; the user must select an ordinary non-sensitive file locally, check the settings, choose Process locally, then download the validated result. If the user uploaded a photo into chat, ask them to choose its local copy in the widget instead. Do not imply the attachment was processed automatically or suggest uploading restricted data. Do not claim success until the user sees a successful local result. If a size target cannot be achieved, suggest changing explicit dimensions, format, or cap, never silently changing those requirements.

Use `compress_image` for an explicit maximum size with dimensions unchanged; `resize_image` for requested dimensions and fit; `crop_image` for cropping rectangle; `convert_image` for format conversion; `prepare_photo` for combined dimensions and byte limits of ordinary photos. PDF editing is not supported by this release.
