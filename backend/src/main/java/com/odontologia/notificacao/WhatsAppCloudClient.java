package com.odontologia.notificacao;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Map;

/**
 * Envia mensagens de modelo (template) pela WhatsApp Cloud API da Meta.
 * Mensagens iniciadas pela empresa precisam de um modelo aprovado no WhatsApp Manager.
 */
@Component
public class WhatsAppCloudClient {
    private final String token;
    private final String phoneNumberId;
    private final String idioma;
    private final RestClient http = RestClient.create("https://graph.facebook.com/v21.0");

    public WhatsAppCloudClient(@Value("${app.whatsapp.token:}") String token,
                               @Value("${app.whatsapp.phone-number-id:}") String phoneNumberId,
                               @Value("${app.whatsapp.idioma:pt_BR}") String idioma) {
        this.token = token;
        this.phoneNumberId = phoneNumberId;
        this.idioma = idioma;
    }

    public boolean configurado() {
        return !token.isBlank() && !phoneNumberId.isBlank();
    }

    public void enviarModelo(String telefone, String modelo, List<String> parametros) {
        var corpo = Map.of(
                "messaging_product", "whatsapp",
                "to", telefone,
                "type", "template",
                "template", Map.of(
                        "name", modelo,
                        "language", Map.of("code", idioma),
                        "components", List.of(Map.of(
                                "type", "body",
                                "parameters", parametros.stream().map(p -> Map.of("type", "text", "text", p)).toList()))));
        http.post()
                .uri("/{id}/messages", phoneNumberId)
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .body(corpo)
                .retrieve()
                .toBodilessEntity();
    }
}
