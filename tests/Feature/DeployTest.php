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
}
