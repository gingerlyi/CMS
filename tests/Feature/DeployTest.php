<?php

namespace Tests\Feature;

use Tests\TestCase;

class DeployTest extends TestCase
{
    public function test_version_shows_the_commit_the_server_runs()
    {
        config(['app.version' => '6781c56']);

        $response = $this->get('/version')->assertOk()->assertHeader('Cache-Control', 'no-store, private');

        // The pipeline compares the whole body with the commit, so nothing else may be in it.
        $this->assertSame('6781c56', $response->getContent());
    }

    public function test_plain_http_visitors_are_sent_to_https()
    {
        $location = $this->get('/cek?nota=SRV-1', ['X-Forwarded-Proto' => 'http'])->assertStatus(301)->headers->get('Location');
        $this->assertMatchesRegularExpression('#^https://[^/]+/cek\?nota=SRV-1$#', $location);
        $this->get('/version', ['X-Forwarded-Proto' => 'https'])->assertOk();

        // Docker's health check talks to the container directly, without the proxy header.
        $this->get('/up')->assertOk();
    }
}
