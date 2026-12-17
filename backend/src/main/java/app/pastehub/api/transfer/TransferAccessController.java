package app.pastehub.api.transfer;

import java.time.Instant;
import java.util.Optional;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import app.pastehub.api.image.ImageTransferService;

/**
 * Shared access endpoints for text and image transfers: metadata, redemption and pickup status.
 */
@RestController
@RequestMapping("/api/v1/transfers")
public class TransferAccessController {

    private final TransferService transferService;
    private final ImageTransferService imageTransferService;

    TransferAccessController(TransferService transferService, ImageTransferService imageTransferService) {
        this.transferService = transferService;
        this.imageTransferService = imageTransferService;
    }

    @GetMapping("/{id}/meta")
    public ResponseEntity<TransferMetaResponse> meta(@PathVariable String id) {
        Optional<TransferService.TransferMeta> text = transferService.meta(id);
        if (text.isPresent()) {
            return ResponseEntity.ok().cacheControl(CacheControl.noStore().cachePrivate())
                    .body(new TransferMetaResponse(text.get().once(), "text", text.get().expiresAt()));
        }
        Optional<ImageTransferService.ImageMeta> image = imageTransferService.meta(id);
        if (image.isPresent()) {
            return ResponseEntity.ok().cacheControl(CacheControl.noStore().cachePrivate())
                    .body(new TransferMetaResponse(image.get().once(), "image", image.get().expiresAt()));
        }
        throw new TransferUnavailableException();
    }

    @PostMapping("/{id}/open")
    public ResponseEntity<?> open(@PathVariable String id) {
        Optional<TransferService.OpenedTransfer> text = transferService.open(id);
        if (text.isPresent()) {
            return ResponseEntity.ok().cacheControl(CacheControl.noStore().cachePrivate())
                    .body(new OpenTransferResponse(text.get().content(), text.get().expiresAt()));
        }
        Optional<ImageTransferService.OpenedImage> image = imageTransferService.open(id);
        if (image.isPresent()) {
            return ResponseEntity.ok().cacheControl(CacheControl.noStore().cachePrivate())
                    .contentType(MediaType.parseMediaType(image.get().mimeType()))
                    .body(image.get().bytes());
        }
        throw new TransferUnavailableException();
    }

    @GetMapping("/{id}/status")
    public ResponseEntity<OpenStatusResponse> status(@PathVariable String id,
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        String token = bearerToken(authorization);
        Optional<Boolean> text = transferService.status(id, token);
        if (text.isPresent()) {
            return ResponseEntity.ok().cacheControl(CacheControl.noStore().cachePrivate())
                    .body(new OpenStatusResponse(text.get()));
        }
        Optional<Boolean> image = imageTransferService.status(id, token);
        if (image.isPresent()) {
            return ResponseEntity.ok().cacheControl(CacheControl.noStore().cachePrivate())
                    .body(new OpenStatusResponse(image.get()));
        }
        throw new TransferUnavailableException();
    }

    private String bearerToken(String authorization) {
        if (authorization == null || !authorization.startsWith("Bearer ")) return null;
        return authorization.substring("Bearer ".length());
    }

    record TransferMetaResponse(boolean once, String kind, Instant expiresAt) { }
    record OpenTransferResponse(String content, Instant expiresAt) { }
    record OpenStatusResponse(boolean opened) { }
}
